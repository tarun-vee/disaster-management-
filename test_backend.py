import unittest
from dsa_logic import Graph, dijkstra, PriorityAllocator
import heapq

class TestDSALogic(unittest.TestCase):
    def test_priority_allocator(self):
        # Setup: Warehouse has 100 units
        allocator = PriorityAllocator(100)
        
        # Region A: Severity 10 (High), Dist 10, Demand 50
        allocator.add_request("Region A", 10, 50, 10)
        
        # Region B: Severity 5 (Med), Dist 5, Demand 50
        allocator.add_request("Region B", 5, 50, 5)
        
        # Region C: Severity 10 (High), Dist 5, Demand 20
        # Should be processed before A because tie-breaker dist (5 < 10)
        allocator.add_request("Region C", 10, 20, 5)
        
        results, total_cost, remaining = allocator.allocate_resources()
        
        # Expected Order:
        # 1. Region C (Sev 10, Dist 5) -> Gets 20. Remaining 80.
        # 2. Region A (Sev 10, Dist 10) -> Gets 50. Remaining 30.
        # 3. Region B (Sev 5, Dist 5) -> Gets 30 (Partial). Remaining 0.
        
        self.assertEqual(results[0]['region_name'], "Region C")
        self.assertEqual(results[0]['allocated'], 20)
        
        self.assertEqual(results[1]['region_name'], "Region A")
        self.assertEqual(results[1]['allocated'], 50)
        
        self.assertEqual(results[2]['region_name'], "Region B")
        self.assertEqual(results[2]['allocated'], 30)
        self.assertEqual(results[2]['status'], "Partially Allocated")
        
        self.assertEqual(remaining, 0)
        
    def test_dijkstra(self):
        g = Graph()
        g.add_edge("A", "B", 10)
        g.add_edge("B", "C", 5)
        g.add_edge("A", "C", 20) 
        # Shortest A->C is A->B->C = 15, Direct is 20
        
        dists, preds = dijkstra(g, "A")
        
        self.assertEqual(dists["C"], 15)
        self.assertEqual(preds["C"], "B")

if __name__ == '__main__':
    unittest.main()
