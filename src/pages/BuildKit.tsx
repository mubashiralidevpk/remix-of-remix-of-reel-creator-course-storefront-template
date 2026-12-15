import { Link } from "react-router-dom";
import { ArrowLeft, Box, Globe, ShieldCheck, Sparkles } from "lucide-react";

const features = [
  {
    icon: Box,
    title: "Drag & Drop Builder",
    description: "Build your storefront visually. No code required — just drag components, customize styles, and publish.",
  },
  {
    icon: Globe,
    title: "Custom Domains",
    description: "Connect your own domain and go live with SSL included. Your store, your brand, your URL.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Payments",
    description: "Built-in Stripe integration handles payments, taxes, and payouts. Start earning from day one.",
  },
  {
    icon: Sparkles,
    title: "Smart Analytics",
    description: "Track views, conversions, and revenue in real-time. Understand your audience and grow faster.",
  },
];

const BuildKit = () => {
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

        <div className="text-center">
          <Sparkles className="mx-auto mb-4 h-10 w-10 text-foreground" />
          <h1 className="text-3xl font-bold text-foreground lg:text-5xl">BuildKit</h1>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted-foreground">
            The fastest way to launch a digital product store. Beautiful templates, built-in payments, and everything you need to start selling.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <button className="rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
              Start for Free
            </button>
            <button className="rounded-lg border-2 border-foreground px-6 py-3 font-semibold text-foreground transition-all hover:bg-foreground hover:text-background">
              View Templates
            </button>
          </div>
        </div>

        <div className="mt-20 grid gap-8 md:grid-cols-2">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-muted-foreground/30"
            >
              <feature.icon className="mb-4 h-8 w-8 text-foreground" />
              <h2 className="text-lg font-semibold text-foreground">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 text-center">
          <h2 className="text-2xl font-bold text-foreground">Trusted by 2,400+ creators</h2>
          <div className="mx-auto mt-8 grid max-w-lg grid-cols-3 gap-8">
            {[
              { stat: "$4.2M", label: "Revenue generated" },
              { stat: "18k+", label: "Products sold" },
              { stat: "99.9%", label: "Uptime" },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-2xl font-bold text-foreground">{item.stat}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuildKit;
