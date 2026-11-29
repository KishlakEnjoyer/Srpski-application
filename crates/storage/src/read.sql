SELECT json_object(
  'revision', revision,
  'data', json_object(
    'version', 2,
    'profile', json_object('id', id, 'createdAt', created_at),
    'settings', json_object(
      'locale', locale, 'theme', theme, 'script', script,
      'lenient', json(CASE lenient WHEN 1 THEN 'true' ELSE 'false' END)
    ),
    'attempts', json((SELECT json_group_array(json_object(
      'id', id, 'lessonId', lesson_id, 'exerciseId', exercise_id, 'exerciseVersion', exercise_version,
      'answer', json(answer), 'grade', json_object('kind', kind,
        'accepted', json(CASE accepted WHEN 1 THEN 'true' ELSE 'false' END)),
      'durationMs', duration_ms, 'hintUsed', json(CASE hint_used WHEN 1 THEN 'true' ELSE 'false' END),
      'skills', json(skills), 'at', at
    )) FROM attempts ORDER BY at)),
    'progress', json((SELECT json_group_array(json_object(
      'lessonId', lesson_id, 'lessonVersion', lesson_version, 'step', step,
      'completed', json(CASE completed WHEN 1 THEN 'true' ELSE 'false' END),
      'feedbackId', feedback_id, 'updatedAt', updated_at
    )) FROM progress)),
    'cards', json((SELECT json_group_array(json_patch(json_object(
      'wordId', word_id, 'addedAt', added_at, 'schedule',
      CASE WHEN due_at IS NULL THEN NULL ELSE json_object(
        'dueAt', due_at, 'lastReviewAt', last_review_at, 'intervalDays', interval_days,
        'repetitions', repetitions, 'lapses', lapses, 'difficulty', difficulty
      ) END
    ), CASE WHEN custom_word IS NULL THEN '{}' ELSE json_object('customWord', json(custom_word)) END)) FROM cards)),
    'reviews', json((SELECT json_group_array(json_object(
      'id', id, 'wordId', word_id, 'rating', rating, 'at', at
    )) FROM reviews ORDER BY at))
  )
) FROM profile WHERE singleton = 1
