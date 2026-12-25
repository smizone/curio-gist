"""Run offline regression tests with no access to browser data or paid services."""
import unittest
from pathlib import Path

if __name__ == '__main__':
    suite=unittest.defaultTestLoader.discover(str(Path(__file__).parent/'tests'))
    if not unittest.TextTestRunner().run(suite).wasSuccessful():
        raise SystemExit(1)
    print('PASS | 6 Python tools checked locally. No Gemini calls.')
