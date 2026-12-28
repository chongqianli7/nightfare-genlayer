"""Exercise contract code in memory. Consensus readings are explicit fixtures."""
import json
import sys
import unittest
from types import SimpleNamespace
from unittest.mock import patch

vm = SimpleNamespace(Contract=object, vm=SimpleNamespace(UserError=ValueError),
                     public=SimpleNamespace(view=lambda f: f, write=lambda f: f),
                     message=SimpleNamespace(sender_address="alice"),
                     eq_principle=SimpleNamespace(strict_eq=lambda fn: fn()),
                     nondet=SimpleNamespace(exec_prompt=lambda prompt: "{}"))
with patch.dict(sys.modules, genlayer=SimpleNamespace(gl=vm, TreeMap=dict)):
    from contracts import main


class Rules(unittest.TestCase):
    def setUp(self):
        vm.message.sender_address = "alice"
        self.c = main.Nightfare()
        self.c.records = {}
        self.key = "alice/1"

    def state(self):
        return json.loads(self.c.inspect_record(self.key))

    def test_unanchored_output(self):
        with patch.object(vm.nondet, "exec_prompt", return_value='{"quote":"fabricated"}'):
            with self.assertRaises(ValueError):
                main.read_facts("policy", {}, "original content", {})

    def test_perfect_then_impeached(self):
        self.c.open_case(1)
        self.assertEqual(len(self.state()["routes"]), 17)
        with patch.object(main, "read_facts", side_effect=[
                ("0","D","AT"), ("1","D","AT"), ("2","H","AT")]):
            for i in range(3):
                self.c.testify(self.key, i, "witness statement")
        self.assertEqual(self.state()["points"], 12)
        self.assertEqual(self.state()["routes"], ["DDH"])
        with self.assertRaises(ValueError):
            self.c.cross_examine(self.key, 1, "self challenge")
        vm.message.sender_address = "reader"
        with patch.object(main, "read_facts", return_value=("SOURCE","GROUNDED")):
            self.c.cross_examine(self.key, 1, "the witness only heard a rumor")
            with self.assertRaises(ValueError):
                self.c.cross_examine(self.key, 2, "attempt another change")
        self.assertEqual(self.state()["routes"], ["DDH","DHH"])
        self.assertEqual(self.state()["points"], 7)

    def test_contradiction_and_hour_lock(self):
        self.c.open_case(1)
        with patch.object(main, "read_facts", side_effect=[
                ("0","D","AT"), ("0","C","NOT"), ("1","C","AT")]):
            self.c.testify(self.key, 0, "first")
            with self.assertRaises(ValueError):
                self.c.testify(self.key, 1, "same hour")
            self.c.testify(self.key, 1, "impossible journey")
        self.assertEqual(self.state()["status"], "contradiction")

    def test_absence(self):
        self.assertEqual(len(main.filter_routes(main.routes(), "0", "D", "NOT")), 12)
