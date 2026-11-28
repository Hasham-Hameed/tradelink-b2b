import sys, os, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from backend.logic import *

T = [{"min_qty": 1, "price": 25000}, {"min_qty": 50, "price": 23500}, {"min_qty": 100, "price": 22000}]

class Logic(unittest.TestCase):
    def test_bulk_pricing_from_brief(self):
        self.assertEqual(unit_price(T, 1), 25000)
        self.assertEqual(unit_price(T, 49), 25000)
        self.assertEqual(unit_price(T, 50), 23500)
        self.assertEqual(unit_price(T, 99), 23500)
        self.assertEqual(unit_price(T, 100), 22000)
        self.assertEqual(unit_price(T, 5000), 22000)
    def test_below_minimum(self):
        self.assertIsNone(unit_price([{"min_qty": 10, "price": 5}], 3))
    def test_unsorted_tiers(self):
        self.assertEqual(unit_price(list(reversed(T)), 60), 23500)
    def test_password(self):
        h = hash_pw("secret123")
        self.assertTrue(check_pw("secret123", h))
        self.assertFalse(check_pw("wrong", h))
        self.assertFalse(check_pw("x", "garbage"))
    def test_keywords(self):
        self.assertEqual(keywords("I need 100 business laptops with 16GB RAM"), ["100", "business", "laptops", "16gb", "ram"])
    def test_ai_cannot_invent(self):
        ai = [{"id": 1, "reason": "ok"}, {"id": 999, "reason": "fake"}, {"id": "x"}, {"id": 1}, "junk"]
        self.assertEqual(keep_valid(ai, {1, 2}), [{"id": 1, "reason": "ok"}])
        self.assertEqual(keep_valid("not a list", {1}), [])

if __name__ == "__main__":
    unittest.main()
