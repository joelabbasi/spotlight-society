"""Publish both dashboard totals together, retaining the last snapshot on failure."""
import json
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

API = 'https://dashboard-endpoint.onrender.com/api/'


def fetch(key):
    for attempt in range(2):
        try:
            with urllib.request.urlopen(API + key, timeout=60) as response:
                return json.load(response)
        except (OSError, json.JSONDecodeError):
            if attempt:
                raise
            time.sleep(4)


def records(payload, key):
    rows = payload.get(key)
    if (payload.get('ok') is not True or payload.get('configured') is not True
            or not isinstance(rows, list) or not rows):
        raise ValueError(f'Dashboard {key} unavailable')
    return rows


def aggregate(project_data, country_data):
    projects = records(project_data, 'projects')
    ids = {str(p['postId']) for p in projects if p.get('postId')}
    if len(ids) != len(projects):
        raise ValueError('Missing or duplicate project IDs')

    # MapView uses the dashboard country list. Location names vary by language.
    countries = records(country_data, 'countries')
    codes = {c['countryCode'].strip().upper() for c in countries if c.get('countryCode')}
    if '' in codes or len(codes) != len(countries):
        raise ValueError('Missing or duplicate country codes')
    return {
        'projects': len(projects),
        'countries': len(countries),
        'updated_at': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'source': 'https://gam-dashboard.github.io/dashboard/#/',
        'feed': API + 'projects',
        'country_feed': API + 'countries',
    }


if __name__ == '__main__':
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'dist/data/stats.json'
    result = aggregate(fetch('projects'), fetch('countries'))
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, indent=2) + '\n')
    print(f"Dashboard: {result['projects']} projects / {result['countries']} countries")
