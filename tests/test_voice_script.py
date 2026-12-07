import unittest

from backend.voice_script import fixed_lines


class VoiceScriptTests(unittest.TestCase):
    def test_fixed_lines_are_loaded_from_the_script(self):
        lines = fixed_lines()
        self.assertIn("Hello, this is Arjun, Acko's AI claim assistant. I'm here to help you with your claim, so you don't have to worry about anything right now. Can you tell me, what happened?", lines)
        self.assertIn("Stand in front of the car, a few steps back.", lines)
        self.assertIn("Take your time. I'm here.", lines)
        self.assertIn("I've got the whole car. Thank you. Let me look at the damage.", lines)

    def test_personalised_lines_are_not_cacheable(self):
        self.assertFalse(any("<" in line or ">" in line for line in fixed_lines()))
        self.assertFalse(any("repair may roughly cost" in line for line in fixed_lines()))


if __name__ == "__main__":
    unittest.main()
