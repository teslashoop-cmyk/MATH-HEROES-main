INSERT INTO heroes (id, name, description, avatar, unlock_level) VALUES
  (5, 'Math Wizard', 'Magic with every number!', '🧙🏽‍♂️', 1),
  (6, 'Number Ninja', 'Quiet, quick, clever!', '🥷🏻', 1),
  (7, 'Rocket Hero', 'Blast off with math!', '🚀', 3),
  (8, 'Science Hero', 'Discover the answer!', '🧪', 3),
  (9, 'Space Explorer', 'Explore every equation!', '🧑🏽‍🚀', 3),
  (10, 'Math Knight', 'Brave against tricky sums!', '🛡️', 3),
  (11, 'Puzzle Hero', 'Every puzzle has a key!', '🧩', 5),
  (12, 'Lightning Hero', 'Think at lightning speed!', '⚡', 5),
  (13, 'Star Hero', 'Shine through every challenge!', '🌟', 5),
  (14, 'Galaxy Hero', 'Your ideas are out of this world!', '🌌', 5),
  (15, 'Brain Hero', 'Big thoughts, bright answers!', '🧠', 5),
  (16, 'Magic Calculator', 'Count on a little magic!', '🧮', 8),
  (17, 'Number Explorer', 'Find the path to correct!', '🧭', 8),
  (18, 'Math Captain', 'Lead your team to victory!', '🧑🏽‍✈️', 8),
  (19, 'Cyber Hero', 'Power up your problem solving!', '🦾', 8),
  (20, 'Rainbow Hero', 'Bring color to every answer!', '🌈', 8)
ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description, avatar=EXCLUDED.avatar, unlock_level=EXCLUDED.unlock_level;
