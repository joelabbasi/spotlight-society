import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from refresh_stats import aggregate


class DashboardTotals(unittest.TestCase):
    projects = dict(ok=True, configured=True, projects=[
        dict(postId=1, locations=[dict(country='Lebanon'), dict(country='لبنان')]),
        dict(postId=2, locations=[]),
    ])

    def totals(self, *codes):
        return aggregate(self.projects, dict(ok=True, configured=True,
                         countries=[dict(countryCode=c) for c in codes]))

    def test_dashboard_list_controls_total(self):
        self.assertEqual(self.totals('LB')['countries'], 1)
        self.assertEqual(self.totals('LB', 'SY')['countries'], 2)
        self.assertEqual(self.totals('LB')['projects'], 2)

    def test_reject_bad_country_data(self):
        for codes in [(), ('LB', 'lb'), ('',), (None,)]:
            with self.assertRaises(ValueError):
                self.totals(*codes)


if __name__ == '__main__':
    unittest.main()
