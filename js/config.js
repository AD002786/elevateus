// Comment storage settings.
//
// Leave both values empty and comments are saved in each visitor's own browser only.
// Fill them in (see README → "Turn on shared comments") and every visitor sees the
// same comments, saved in your Supabase database.
//
// The anon key is meant to be public — it only allows what the database's
// row-level-security policies in supabase/schema.sql allow (read + add comments).

window.EVU_CONFIG = {
  supabaseUrl: 'https://tmtzpgnavwaznwmeyeki.supabase.co',
  supabaseAnonKey: 'sb_publishable_92JHsxe0VzPKcyBva4Qulg_xFGBrzwG'  // publishable key: safe to be public
};
