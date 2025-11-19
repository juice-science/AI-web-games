import math
from collections import defaultdict

# ----------------------------------------------------
# 1. 생산 데이터베이스 정의
# ----------------------------------------------------
# key: 제품 이름
# value: {"time": 단위당 생산 시간(초), "facility": 필요한 시설, "recipe": {재료: 개수}}
PRODUCTION_DATA = {
    "회로": {"time": 1, "facility": "공장", "recipe": {"철": 1, "구리": 5}},
    "콘크리트": {"time": 8, "facility": "대장간", "recipe": {"모래": 10, "철근": 1}},
    "철근": {"time": 4, "facility": "작업소", "recipe": {"강철": 3}},
    "강철" : {"time": 8, "facility": "대장간", "recipe": {"흑연": 1, "철광석": 6}},
    "철": {"time": 2, "facility": "용광로", "recipe": {"철광석": 1}},
    "구리": {"time": 2, "facility": "용광로", "recipe": {"구리광석": 1}},
    "모래": {"time": 1.5, "facility": "작업소", "recipe": {"돌": 1}},
    "철광석": {"time": 1, "facility": "원자재", "recipe": {}},
    "구리광석": {"time": 1, "facility": "원자재", "recipe": {}},
    "흑연": {"time": 1, "facility": "원자재", "recipe": {}},
    "돌": {"time": 1, "facility": "원자재", "recipe": {}},
}

# ----------------------------------------------------
# 2. 총 필요량 계산 함수 (재귀)
# ----------------------------------------------------
def get_total_requirements(target_product, data, required_qty=1, requirements=None):
    """
    목표 제품 1개 생산에 필요한 모든 중간재 및 원자재의 총 필요량을 계산합니다.
    """
    if requirements is None:
        requirements = defaultdict(int)

    # 현재 제품의 필요량을 누적
    requirements[target_product] += required_qty

    # 원자재는 레시피가 없으므로 종료
    if not data[target_product]["recipe"]:
        return requirements

    # 레시피의 각 재료에 대해 재귀적으로 필요량 계산
    for ingredient, qty_per_unit in data[target_product]["recipe"].items():
        # 총 필요량: 현재 제품 필요 개수 * 단위당 재료 개수
        total_ingredient_qty = required_qty * qty_per_unit
        get_total_requirements(ingredient, data, total_ingredient_qty, requirements)

    return requirements

# ----------------------------------------------------
# 3. 최소 시간 계산 함수 (재귀 및 메모이제이션)
# ----------------------------------------------------
def calculate_min_production_time(target_product, facility_counts, data=PRODUCTION_DATA):
    """
    목표 제품 1개를 생산하는 데 걸리는 최소 시간을 계산합니다.

    Args:
        target_product (str): 생산 목표 제품 이름.
        facility_counts (dict): {"시설 이름": 개수} 형태의 설비 개수 정보.
        data (dict): 생산 레시피 데이터.

    Returns:
        float: 최소 생산 시간 (초).
    """
    
    # 1. 목표 제품의 모든 재료 총 필요량 계산
    total_requirements = get_total_requirements(target_product, data)
    
    # 2. 시간을 저장할 메모이제이션(캐시) 딕셔너리
    memo = {}

    def get_completion_time(product_name):
        """특정 제품의 '총 필요량'이 완성되는 시간을 반환합니다."""
        
        # 캐시된 값이 있으면 즉시 반환 (중복 계산 방지)
        if product_name in memo:
            return memo[product_name]

        product_info = data[product_name]
        
        # 원자재는 생산 시간이 0
        if not product_info["recipe"]:
            return 0
        
        # ----------------------------------------------------
        # (A) 의존성 완료 시간 계산 (생산 시작 시간 결정)
        # ----------------------------------------------------
        max_dependency_finish_time = 0
        
        # 이 제품을 만들기 위해 필요한 모든 재료가 완성되는 시간을 재귀적으로 계산
        for ingredient in product_info["recipe"].keys():
            # 재귀 호출: 재료의 총 필요량이 완성되는 시간
            dependency_time = get_completion_time(ingredient)
            max_dependency_finish_time = max(max_dependency_finish_time, dependency_time)

        # ----------------------------------------------------
        # (B) 현재 공정 시간 계산 (병렬 처리 반영)
        # ----------------------------------------------------
        unit_time = product_info["time"]
        facility_type = product_info["facility"]
        required_qty = total_requirements[product_name] # 이 제품의 총 필요량
        
        # 현재 제품 생산에 필요한 총 시간 (병렬 처리 적용)
        # 시간 = ⌈총 필요량 / 시설 개수⌉ * 단위 시간
        facility_count = facility_counts.get(facility_type, 0)
        if facility_count <= 0:
            # 시설이 없으면 무한대 시간 반환 (생산 불가능)
            return float('inf') 
            
        production_time = math.ceil(required_qty / facility_count) * unit_time
        
        # ----------------------------------------------------
        # (C) 최종 완료 시간
        # ----------------------------------------------------
        completion_time = max_dependency_finish_time + production_time
        
        # 계산된 시간을 저장하고 반환
        memo[product_name] = completion_time
        return completion_time

    # 최종 목표 제품의 완료 시간 호출
    return get_completion_time(target_product)

# ----------------------------------------------------
# 4. 사용 예시
# ----------------------------------------------------
print("--- 생산 최소 시간 계산 시뮬레이션 ---")

print(f" - 철근의 총 필요량 (철강석): {get_total_requirements('철근', PRODUCTION_DATA)['철광석']}개")
print(f" - 철근의 총 필요량 (돌): {get_total_requirements('철근', PRODUCTION_DATA)['돌']}개\n")

def calculate_result(item, FACILITY):
    for ft in FACILITY:
        print(f"{ft}: {FACILITY[ft]}")

    time = calculate_min_production_time(item, FACILITY)
    print(f" - 최종 소요 시간: {time}초\n")
    
    
# 시나리오 1: 시설이 각각 1개씩 있을 때
time_1 = calculate_result("회로", {"공장": 1, "용광로": 1})

# 시나리오 2: 시설이 각각 2개씩 있을 때
time_2 = calculate_result("회로", {"공장": 2, "용광로": 2})

# 시나리오 3: 공장이 용광로보다 훨씬 많을 때 (병목 현상 확인)
time_3 = calculate_result("콘크리트", {"공장": 10, "용광로": 1, "작업소":1, "대장간":4})

# 시나리오 1: 용광로가 공장보다 훨씬 많을 때
time_4 = calculate_result("콘크리트",  {"공장": 1, "용광로": 10, "작업소":10, "대장간":4})
