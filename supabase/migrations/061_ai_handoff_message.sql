-- 061_ai_handoff_message
-- Custom text the AI auto-reply sends the customer when it hands a chat
-- to a human. NULL = use the built-in default message.
ALTER TABLE ai_configs ADD COLUMN IF NOT EXISTS handoff_message text;

COMMENT ON COLUMN ai_configs.handoff_message IS
  'Message sent to the customer when the AI bot hands the conversation to a human. NULL uses the default.';
