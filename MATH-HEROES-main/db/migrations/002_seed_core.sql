INSERT INTO heroes (id, name, description, avatar, unlock_level) VALUES
  (1, 'Blue Boy', 'Fast and brave!', '🧒🏻', 1),
  (2, 'Red Girl', 'Bright and bold!', '👧🏽', 1),
  (3, 'Robo', 'Smart and powerful!', '🤖', 3),
  (4, 'Panda', 'Calm and clever!', '🐼', 5)
ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description, avatar=EXCLUDED.avatar, unlock_level=EXCLUDED.unlock_level;

INSERT INTO achievements (code, name_en, name_fr, name_ar, description_en, description_fr, description_ar, icon) VALUES
  ('FIRST_VICTORY', 'First Victory', 'Première victoire', 'النصر الأول', 'Win your first match.', 'Gagne ton premier match.', 'اربح مباراتك الأولى.', '🏆'),
  ('SPEED_MASTER', 'Speed Master', 'Maître de la vitesse', 'بطل السرعة', 'Answer 5 questions quickly.', 'Réponds vite à 5 questions.', 'أجب عن 5 أسئلة بسرعة.', '⚡'),
  ('MATH_STARTER', 'Math Starter', 'Débutant en maths', 'بطل الرياضيات', 'Answer 50 questions.', 'Réponds à 50 questions.', 'أجب عن 50 سؤالاً.', '🎯'),
  ('MATH_MASTER', 'Math Master', 'Maître des maths', 'سيد الرياضيات', 'Answer 100 questions.', 'Réponds à 100 questions.', 'أجب عن 100 سؤال.', '🧠'),
  ('PERFECT_GAME', 'Perfect Game', 'Partie parfaite', 'لعبة مثالية', 'Finish a match with 90% accuracy.', 'Termine avec 90% de réussite.', 'أنهِ المباراة بدقة 90٪.', '💎'),
  ('COMBO_HERO', 'Combo Hero', 'Héros du combo', 'بطل السلسلة', 'Reach combo x5.', 'Atteins un combo x5.', 'حقق سلسلة x5.', '🔥'),
  ('POWER_PULL_HERO', 'Power Pull Hero', 'Héros Power Pull', 'بطل السحب القوي', 'Activate Power Pull.', 'Active Power Pull.', 'فعّل السحب القوي.', '💪'),
  ('WIN_STREAK', 'Win Streak', 'Série de victoires', 'سلسلة انتصارات', 'Win 3 matches.', 'Gagne 3 matchs.', 'اربح 3 مباريات.', '🏅'),
  ('THREE_STAR_HERO', 'Three-Star Hero', 'Héros trois étoiles', 'بطل الثلاث نجوم', 'Earn 3 stars on a level.', 'Gagne 3 étoiles dans un niveau.', 'اكسب 3 نجوم في مستوى.', '⭐'),
  ('LEVEL_MASTER', 'Level Master', 'Maître des niveaux', 'سيد المستويات', 'Complete Math Forest.', 'Termine Math Forest.', 'أكمل غابة الرياضيات.', '👑')
ON CONFLICT (code) DO NOTHING;
