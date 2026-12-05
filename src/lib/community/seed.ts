// SYNTHETIC demo posts: fictional pseudonyms and content, written to show the tone we want.
// Marked demo=true and shown with a "demo post" tag.
import type { StoredPost } from "./store";

export function seedPosts(): StoredPost[] {
  const now = Date.now();
  const h = 36e5;
  let n = 0;
  const mk = (p: Partial<StoredPost> & Pick<StoredPost, "alias" | "body" | "topic">, ago: number): StoredPost => ({
    id: `seed-${++n}`, parent: null, cw: false, created: now - ago * h, support: 0, replies: 0, expert: false, demo: true,
    status: "published", tokenHash: null, reports: 0, flags: [], ...p,
  });
  const a = mk({ alias: "Meskel_Flower_31", topic: "account", support: 12, body: "Someone on Telegram said they were \"Telegram support\" and asked me for the code I just received. I almost sent it. Has this happened to anyone else? How did you secure your account after?" }, 30);
  const b = mk({ alias: "Entoto_Hill_48", topic: "support", cw: true, support: 21, body: "ከቀድሞ ጓደኛዬ ጋር ከተለያየን በኋላ በየቀኑ ማታ መልዕክት ይልካል። ስልኬን ማጥፋት ፈራሁ። ብቻዬን እንዳልሆንኩ ማወቅ ፈልጌ ነው።" }, 20);
  const c = mk({ alias: "Verified legal professional", topic: "expert", expert: true, support: 17, body: "General information, not advice for your case: the Criminal Code covers intimidation (Art. 580) and threats to disclose something to force you to do what someone wants (Art. 581). If you want to understand your options, EWLA offers free legal support for women (toll-free 7711). Keep your evidence with dates." }, 18);
  const d = mk({ alias: "Rainy_Season_12", topic: "evidence", support: 6, body: "Tip I learned here: when you screenshot threatening messages, make sure the date and the account name are visible, and export the chat too. Keep copies somewhere the other person can't reach." }, 10);
  const e = mk({ alias: "Birbirsa_Tree_27", topic: "workplace", support: 9, body: "Hoggansi koo halkan ergaa hin barbaachisne naaf erga, hojii koo dhabuun sodaadha. Namni haala walfakkaataa keessa darbe jiraa? Akkamitti ragaa kuufattan?" }, 6);
  const f = mk({ alias: "Verified psychosocial professional", topic: "expert", expert: true, support: 14, body: "Feeling shocked, numb, angry or unable to sleep after online threats are common reactions, not a weakness. Small steps help: talk to one person you trust, keep a routine, and take breaks from the phone when you can. You deserve support." }, 3);
  const r1 = mk({ alias: "Acacia_Leaf_63", topic: "account", parent: a.id, support: 4, body: "Yes! Same thing happened to me. I turned on two-step verification in Settings → Privacy and Security, and checked Active Sessions to log out devices I didn't know." }, 28);
  const r2 = mk({ alias: "Quiet_Star_19", topic: "support", parent: b.id, support: 8, body: "አንቺ ብቻሽን አይደለሽም። እኔም ተመሳሳይ ነገር አጋጥሞኛል። መልዕክቶቹን አስቀምጫለሁ፣ ከዚያ ከእህቴ ጋር ተነጋገርኩ። በጣም ረድቶኛል። 🤍" }, 19);
  a.replies = 1; b.replies = 1;
  // oldest first so the newest ends up on top of the feed
  return [a, r1, b, r2, c, d, e, f].sort((x, y) => x.created - y.created);
}
