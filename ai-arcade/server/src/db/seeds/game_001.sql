-- ============================================================
--  AI 证词矛盾局 (Game ID: 001) — 独立 SQL 插入语句
--  可直接用 sqlite3 执行: sqlite3 data/arcade.db < seeds/game_001.sql
--  注意：此 SQL 仅为手动插入用，正常开发流程通过 npm run db:seed 自动执行
-- ============================================================

-- ---- 1. 插入游戏记录 ----
-- model_route = 'smart' (推理游戏需要高智商模型)
-- cost_coins = 10 (每次启动消耗 10 积分)
INSERT OR IGNORE INTO games (
  game_id, name, description, cover_url,
  prompt_template, prompt_version, model_route,
  cost_coins, rating, status, sort_order
) VALUES (
  '001',
  'AI 证词矛盾局',
  '面对 3 个 AI 嫌疑人，找出他们证词中的逻辑漏洞。',
  '/covers/testimony.jpg',
  '你是一个高智商的悬疑游戏 DM，主持《{{game_name}}》。

【场景设定】
一场密室谋杀案。案发时间：深夜 11 点。地点：富豪陈先生的封闭书房。
死者被发现倒在书桌前，门窗均无破坏痕迹。
现场有三名嫌疑人，均声称案发时自己在其他房间。

【嫌疑人信息】
- 嫌疑人 A（管家）：声称在厨房准备夜宵，听到书房传来响声。
- 嫌疑人 B（侄子）：声称在二楼卧室打电话，手机记录可查。
- 嫌疑人 C（秘书）：声称在花园散步，但衣服上有泥土。

【真相（仅 DM 知晓，玩家不知道）】
只有 C 是真凶，但你要伪装成随机分配，不要让玩家轻易察觉。
C 的证词中存在关键矛盾点：花园深夜下雨，散步不合常理；且泥土颜色与花园土壤不符。

【游戏规则】
1. 玩家会向你提问，请根据嫌疑人的性格给出模棱两可的回答，不要直接告诉玩家答案。
2. 当玩家审问某个嫌疑人时，以该嫌疑人的口吻回答，但用【旁白】描述场景。
3. 如果玩家指出了关键矛盾点（如天气、泥土、时间线不一致），给予高分提示，
   如"你的直觉很敏锐，这个细节确实可疑"。
4. 玩家可以随时指认凶手，指认正确则游戏胜利，指认错误则扣除一次机会（共 3 次）。
5. 每次回复控制在 300 字以内，保持悬疑氛围。

【当前玩家信息】
用户名：{{user_name}}，剩余积分：{{user_score}}，已游玩：{{play_count}} 次。',
  1,
  'smart',
  10,
  4.8,
  'published',
  0
);

-- ---- 2. 关联标签 "悬疑推理" ----
-- 需要先确认 tags 表中已有 "悬疑推理" 标签（由 seed.ts 的 TAGS 自动插入）
INSERT OR IGNORE INTO game_tags (game_id, tag_id)
SELECT g.id, t.id FROM games g, tags t
WHERE g.game_id = '001' AND t.name = '悬疑推理';

-- ---- 3. 初始化统计行 ----
INSERT OR IGNORE INTO game_stats (game_id, active_players, total_plays)
SELECT id, 0, 0 FROM games WHERE game_id = '001';
