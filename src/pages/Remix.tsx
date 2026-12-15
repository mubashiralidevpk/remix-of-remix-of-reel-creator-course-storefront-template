import { Link } from "react-router-dom";
import { ArrowLeft, Copy, Layers, Palette, Zap } from "lucide-react";

const Remix = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-6 py-8 md:px-8 lg:px-12">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to store
        </Link>

        <h1 className="text-3xl font-bold text-foreground lg:text-4xl">Remix This Template</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
          Make this store your own. Duplicate the template, customize it with your brand, and launch your digital product shop in minutes.
        </p>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {[
            {
              icon: Copy,
              title: "1. Duplicate",
              description: "Clone this template to your own workspace with a single click. All components and styling are included.",
            },
            {
              icon: Palette,
              title: "2. Customize",
              description: "Swap in your products, update colors and typography, and make the store reflect your brand identity.",
            },
            {
              icon: Zap,
              title: "3. Launch",
              description: "Connect your payment provider, set up your domain, and start selling to customers worldwide.",
            },
          ].map((step) => (
            <div
              key={step.title}
              className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-muted-foreground/30"
            >
              <step.icon className="mb-4 h-8 w-8 text-foreground" />
              <h2 className="text-lg font-semibold text-foreground">{step.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-2xl border border-border bg-card p-8 text-center">
          <Layers className="mx-auto mb-4 h-10 w-10 text-foreground" />
          <h2 className="text-2xl font-bold text-foreground">Ready to build?</h2>
          <p className="mt-2 text-muted-foreground">
            Join 2,400+ creators who've launched their store with BuildKit.
          </p>
          <button className="mt-6 rounded-lg bg-primary px-8 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
            Get Started — Free
          </button>
        </div>
      </div>
    </div>
  );
};

export default Remix;
