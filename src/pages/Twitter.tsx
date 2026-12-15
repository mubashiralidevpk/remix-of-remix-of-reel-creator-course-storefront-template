import { Link } from "react-router-dom";
import { ArrowLeft, ExternalLink, Heart, MessageCircle, Repeat2 } from "lucide-react";

const tweets = [
  {
    handle: "@alexmorgan",
    date: "Mar 14",
    content: "Just shipped a massive update to BuildKit — new product card layouts, better mobile experience, and dark mode improvements. Check it out 🚀",
    likes: 234,
    retweets: 47,
    replies: 18,
  },
  {
    handle: "@alexmorgan",
    date: "Mar 10",
    content: "The response to our marketplace template has been incredible. Over 2,000 stores launched in the first month. Thank you all for the support 🙏",
    likes: 891,
    retweets: 126,
    replies: 63,
  },
  {
    handle: "@alexmorgan",
    date: "Mar 5",
    content: "Hot take: the best digital product store is the one you actually ship. Stop tweaking and start selling. BuildKit makes it easy.",
    likes: 1203,
    retweets: 289,
    replies: 94,
  },
  {
    handle: "@alexmorgan",
    date: "Feb 28",
    content: "Working on something new — a remix system that lets creators fork and customize templates instantly. Coming soon to BuildKit ✨",
    likes: 456,
    retweets: 78,
    replies: 31,
  },
];

const Twitter = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl px-6 py-8 md:px-8">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to store
        </Link>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Alex Morgan</h1>
            <p className="text-muted-foreground">@alexmorgan</p>
          </div>
          <a
            href="#"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
          >
            Follow on X
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Building @BuildKit — tools for creators who sell digital products. Designer, developer, eternal optimist.
          📍 San Francisco
        </p>

        <div className="mt-4 flex gap-4 text-sm">
          <span className="text-foreground font-medium">1,247 <span className="text-muted-foreground font-normal">Following</span></span>
          <span className="text-foreground font-medium">18.3k <span className="text-muted-foreground font-normal">Followers</span></span>
        </div>

        <div className="mt-8 divide-y divide-border">
          {tweets.map((tweet, i) => (
            <div key={i} className="py-6">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-foreground">{tweet.handle}</span>
                <span className="text-muted-foreground">· {tweet.date}</span>
              </div>
              <p className="mt-2 leading-relaxed text-foreground">{tweet.content}</p>
              <div className="mt-3 flex gap-6 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
                  <MessageCircle className="h-4 w-4" /> {tweet.replies}
                </span>
                <span className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
                  <Repeat2 className="h-4 w-4" /> {tweet.retweets}
                </span>
                <span className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
                  <Heart className="h-4 w-4" /> {tweet.likes}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Twitter;
