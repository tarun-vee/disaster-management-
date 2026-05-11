import heapq
import math

class Graph:
    def __init__(self):
        """
        Adjacency list implementation of a graph.
        Key: Node name (string)
        Value: List of tuples (neighbor, weight)
        """
        self.adj_list = {}

    def add_edge(self, u, v, weight):
        """Adds a directed edge from u to v with weight."""
        if u not in self.adj_list:
            self.adj_list[u] = []
        if v not in self.adj_list:
            self.adj_list[v] = []
            
        self.adj_list[u].append((v, float(weight)))
        # Assuming road networks are undirected for simplicity in cost, 
        # but can be directed. For now, we add both ways for undirected behavior.
        self.adj_list[v].append((u, float(weight)))

    def get_neighbors(self, node):
        return self.adj_list.get(node, [])

    def get_all_nodes(self):
        return list(self.adj_list.keys())

def dijkstra(graph: Graph, start_node: str):
    """
    Implements Dijkstra's Algorithm to find shortest paths from start_node.
    Returns:
        distances: Dict {node: shortest_distance}
        predecessors: Dict {node: previous_node} (for path reconstruction)
    Time Complexity: O((V + E) log V) using binary heap
    """
    if start_node not in graph.adj_list:
        return {}, {}

    distances = {node: float('inf') for node in graph.get_all_nodes()}
    distances[start_node] = 0
    pq = [(0, start_node)]  # (distance, node)
    predecessors = {node: None for node in graph.get_all_nodes()}
    visited = set()

    while pq:
        current_dist, current_node = heapq.heappop(pq)

        if current_node in visited:
            continue
        visited.add(current_node)

        for neighbor, weight in graph.get_neighbors(current_node):
            distance = current_dist + weight
            if distance < distances[neighbor]:
                distances[neighbor] = distance
                predecessors[neighbor] = current_node
                heapq.heappush(pq, (distance, neighbor))

    return distances, predecessors

class PriorityAllocator:
    def __init__(self, resource_limit):
        self.resource_limit = resource_limit
        self.pq = []  # Max Heap (using min heap with negated values)

    def add_request(self, region_name, severity, demand, distance_from_warehouse):
        """
        Push request to priority queue.
        Priority criteria:
        1. Higher Severity (primary) - Negate to use Min Heap as Max Heap
        2. Lower Distance (secondary) - Use as is (tiebreaker)
        """
        # Python's heapq is a min-heap.
        # To simulate max-heap for severity, we store -severity.
        # For distance, we want smaller distance to be higher priority in tie-break,
        # so we keep it positive (standard comparison).
        
        # Priority Tuple: (-severity, distance, demand, region_name)
        heapq.heappush(self.pq, (-severity, distance_from_warehouse, demand, region_name))

    def allocate_resources(self):
        """
        Greedy allocation strategy.
        Pops from PQ and allocates until resources run out.
        """
        allocation_results = []
        total_cost = 0
        remaining_resources = self.resource_limit

        while self.pq and remaining_resources > 0:
            neg_severity, distance, demand, region_name = heapq.heappop(self.pq)
            severity = -neg_severity
            
            allocated_amount = min(demand, remaining_resources)
            
            # Cost model: Distance * Amount (Basic logistics cost) used for calculation stats,
            # NOT for optimization in this greedy step (already optimized by priority func)
            # Actually, standard VRP minimizes cost, but here 'Priority' overrides cost 
            # except for tie-breaking.
            
            # If unreachable (inf distance), we cannot allocate
            if distance == float('inf'):
                status = "Unreachable"
                allocated_amount = 0
            elif allocated_amount == demand:
                status = "Fully Allocated"
            else:
                status = "Partially Allocated"

            remaining_resources -= allocated_amount
            cost = distance * allocated_amount if distance != float('inf') else 0
            total_cost += cost

            allocation_results.append({
                "region_name": region_name,
                "severity": severity,
                "demand": demand,
                "allocated": allocated_amount,
                "status": status,
                "distance": distance,
                "cost": cost
            })

        # Process any remaining requests that couldn't be served
        while self.pq:
            neg_severity, distance, demand, region_name = heapq.heappop(self.pq)
            allocation_results.append({
                "region_name": region_name,
                "severity": -neg_severity,
                "demand": demand,
                "allocated": 0,
                "status": "Out of Stock",
                "distance": distance,
                "cost": 0
            })

        return allocation_results, total_cost, remaining_resources
