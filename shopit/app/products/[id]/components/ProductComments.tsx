"use client";
import { useState } from "react";

// Comments section. The old version was a painting: a textarea with a
// placeholder glued by negative margin, a "your score" label with no
// score input, and a submit button with no handler. Now: real controlled
// textarea, a working 1-5 star rating, and an honest submit — there is no
// comment-posting endpoint on the API yet, so submitting says so instead
// of pretending to save. Existing comments render on cards; the "be the
// first" header only shows when there are none. Sole importer: page.tsx.
type Comment = { comment: string; commentedBy: string; date: string };

export default function ProductComments({
  comments,
  title,
}: {
  comments: Comment[];
  title: string;
}) {
  const [text, setText] = useState("");
  const [score, setScore] = useState(0);
  const [hoverScore, setHoverScore] = useState(0);

  const submit = () => {
    // No POST endpoint for comments exists yet — say so instead of
    // faking a save. When the endpoint lands, this posts there.
    alert("ارسال دیدگاه به‌زودی فعال می‌شود");
  };

  return (
    <div className="mt-8 p-4 sm:p-8" dir="rtl">
      {/* compose card */}
      <div className="rounded-xl border border-[#eee] bg-white p-6 flex flex-col gap-4">
        <div className="text-lg font-bold text-[#111]">
          {comments.length === 0
            ? `اولین نفری باشید که درباره «${title}» می‌نویسد`
            : "دیدگاه خود را بنویسید"}
        </div>

        {/* score */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-[#555]">
            امتیاز شما:
          </span>
          <div
            className="flex gap-1"
            role="radiogroup"
            aria-label="امتیاز به محصول"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={score === star}
                aria-label={`${star} ستاره`}
                onClick={() => setScore(star)}
                onMouseEnter={() => setHoverScore(star)}
                onMouseLeave={() => setHoverScore(0)}
                className={`text-2xl transition-colors ${
                  star <= (hoverScore || score)
                    ? "text-[#fcb800]"
                    : "text-[#ddd]"
                }`}
              >
                ★
              </button>
            ))}
          </div>
        </div>

        {/* textarea — placeholder is a real placeholder now */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="بررسی خود را این‌جا بنویسید..."
          rows={4}
          className="w-full rounded-lg border border-[#eee] bg-[#fafafa] p-4 text-sm text-[#333] outline-none focus:border-[#fcb800] focus:ring-2 focus:ring-[#fcb800]/20 transition-colors resize-y"
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={submit}
            disabled={text.trim() === ""}
            className="rounded-md bg-[#fcb800] text-black text-sm font-bold px-6 py-2.5 hover:bg-[#f0ad00] transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111]/40"
          >
            ارسال دیدگاه
          </button>
        </div>
      </div>

      {/* existing comments */}
      {comments.length > 0 && (
        <div className="mt-8 flex flex-col gap-4">
          <div className="text-xl font-bold text-[#111]">دیدگاه‌ها</div>
          {comments.map((comment, i) => (
            <div
              key={i}
              className="rounded-xl border border-[#eee] bg-[#fafafa] p-4 sm:p-5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-[#333]">
                  {comment.commentedBy}
                </span>
                <span className="text-xs text-[#aaa]" dir="ltr">
                  {comment.date}
                </span>
              </div>
              <div className="mt-2 text-sm text-[#555] leading-7">
                {comment.comment}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}