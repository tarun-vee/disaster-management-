 # Test Case 1: Chennai Floods Simulation

## 🔹 Scenario Overview
- **Disaster Type**: Urban Flooding
- **Location**: Chennai, Tamil Nadu, India
- **Description**: Heavy rainfall has caused widespread flooding across Chennai, severely impacting infrastructure, residential areas, and essential services. Multiple regions require immediate disaster relief resources.

## 🔹 Warehouse Details
- **Location**: Bengaluru, Karnataka, India
- **Total Available Resources**: 6000 units

## 🔹 Affected Regions (Input)

| Region Name | Location Input | Severity (1-10) | Demand (Units) |
| :--- | :--- | :--- | :--- |
| **North Chennai** | Chennai, Tamil Nadu | **9** | 1800 |
| **Central Chennai** | Chennai, Tamil Nadu | **8** | 1500 |
| **South Chennai** | Chennai, Tamil Nadu | **7** | 1200 |
| **Tambaram** | Tambaram, Tamil Nadu | **6** | 900 |
| **Chengalpattu** | Chengalpattu, Tamil Nadu | **5** | 800 |

**Total Demand**: 6200 Units
**Total Supply**: 6000 Units
**Deficit**: 200 Units

## 🔹 Expected System Behavior
1.  **Prioritization**: The system must prioritize regions with higher severity (9 -> 8 -> ...).
2.  **Routing**: Use Dijkstra’s Algorithm to find shortest road paths from Bengaluru.
3.  **Allocation**:
    -   Allocate full demand to highest priority regions first.
    -   Continue until resources are exhausted.
    -   The last region (lowest priority) should receive partial allocation.

## 🔹 Expected Allocation Limits

| Priority | Region | Severity | Demand | Allocated | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | North Chennai | 9 | 1800 | **1800** | Full |
| 2 | Central Chennai | 8 | 1500 | **1500** | Full |
| 3 | South Chennai | 7 | 1200 | **1200** | Full |
| 4 | Tambaram | 6 | 900 | **900** | Full |
| 5 | Chengalpattu | 5 | 800 | **600** | **Partial** |

**Total Allocated**: 6000 Units
**Remaining Resources**: 0 Units
**Unfulfilled Demand**: 200 Units (in Chengalpattu)

## 🔹 Edge Cases Covered
-   **Demand > Supply**: Validates that the system stops correctly when resources run out.
-   **Partial Allocation**: Validates that the system allocates the *remainder* to the last possible region rather than skipping it.
-   **Severity Conflict**: Ensures Severity 9 is served before Severity 5, regardless of distance (assuming default strict severity priority).
-   **Real Road Routing**: Bengaluru to Chennai (~350km) is calculated via OSRM.

## 🔹 Algorithmic Explanation
1.  **Graph Construction**: Nodes are created for Bengaluru and all Chennai regions. Weights are set to driving distances (approx 340-360km).
2.  **Dijkstra's Algorithm**: Running Dijkstra from Bengaluru establishes the cost (distance) to each node.
    -   *Note*: Since all targets are roughly in the same direction/cluster from Bengaluru, costs will be similar (~350km).
3.  **Max-Heap Priority Queue**:
    -   The Heap stores tuples: `(-Severity, Distance, RegionObject)`.
    -   This guarantees we pop `North Chennai` (Severity 9) before `Chengalpattu` (Severity 5).
4.  **Greedy Allocation**:
    -   We iterate through the sorted/popped list.
    -   We fulfill demands until `Current_Resources` drops to `0`.

---
*This test case demonstrates the system's ability to handle resource scarcity and prioritize human life (Severity) over logistical ease, while still calculating logistical costs.*
