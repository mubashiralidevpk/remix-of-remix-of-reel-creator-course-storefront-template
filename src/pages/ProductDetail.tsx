import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Star, Download, Users } from "lucide-react";
import mobileIconsImg from "@/assets/product-mobile-icons.jpg";
import ancientScriptImg from "@/assets/product-ancient-script.jpg";
import metallicBundleImg from "@/assets/product-metallic-bundle.jpg";
import dynamicTypefaceImg from "@/assets/product-dynamic-typeface.jpg";

const productData: Record<string, {
  imageUrl: string;
  productName: string;
  creator: string;
  price: string;
  rating: number;
  downloads: string;
  description: string;
  details: string[];
  includes: string[];
}> = {
  "mobile-icons": {
    imageUrl: mobileIconsImg,
    productName: "Mobile Icons",
    creator: "Alex River",
    price: "$28",
    rating: 4.8,
    downloads: "12.4k",
    description: "A comprehensive set of 200+ meticulously crafted mobile app icons, designed for iOS and Android platforms. Each icon follows modern design guidelines with pixel-perfect precision and consistent styling across the entire collection.",
    details: [
      "200+ unique icons in multiple sizes",
      "Available in SVG, PNG, and Figma formats",
      "Regular updates with new icons quarterly",
      "Compatible with iOS 17+ and Material Design 3",
    ],
    includes: [
      "Light & dark mode variants",
      "Editable source files (Figma & Sketch)",
      "Commercial license included",
      "Free lifetime updates",
    ],
  },
  "ancient-script": {
    imageUrl: ancientScriptImg,
    productName: "Ancient Script",
    creator: "Maria Santos",
    price: "$10+",
    rating: 4.6,
    downloads: "8.2k",
    description: "A playful and vibrant display typeface inspired by ancient Baybayin letterforms, reimagined with a contemporary twist. Perfect for branding, posters, social media graphics, and any project that demands character and cultural flair.",
    details: [
      "Full uppercase and lowercase character set",
      "Numerals and special characters included",
      "OpenType features with stylistic alternates",
      "Optimized for both print and screen",
    ],
    includes: [
      "OTF and TTF font files",
      "Web font kit (WOFF, WOFF2)",
      "Specimen PDF with usage examples",
      "Desktop and web license",
    ],
  },
  "metallic-style-template-bundle": {
    imageUrl: metallicBundleImg,
    productName: "Metallic Style Template Bundle",
    creator: "Visual Collective",
    price: "$25",
    rating: 4.9,
    downloads: "5.7k",
    description: "A premium collection of chrome and metallic 3D design templates for creating stunning visual assets. Includes ready-to-use scenes, textures, and mockups with customizable lighting and materials for a professional, high-end aesthetic.",
    details: [
      "15 fully editable 3D scene templates",
      "50+ chrome and metallic textures",
      "Works with Blender, Cinema 4D, and Figma",
      "4K resolution renders included",
    ],
    includes: [
      "Source project files for all scenes",
      "Texture atlas and material library",
      "Video tutorial walkthrough (45 min)",
      "Extended commercial license",
    ],
  },
  "dynamic-typeface": {
    imageUrl: dynamicTypefaceImg,
    productName: "Dynamic Typeface",
    creator: "Type Haven",
    price: "£15",
    rating: 4.7,
    downloads: "3.1k",
    description: "A fun, expressive display typeface featuring hand-drawn bubble letterforms with a rounded 3D aesthetic. Each character has its own personality, making it perfect for playful branding, children's products, packaging, and eye-catching headlines.",
    details: [
      "Full character set with multilingual support",
      "3 weight variations (Light, Regular, Bold)",
      "Contextual alternates for natural flow",
      "Kerning optimized for large display sizes",
    ],
    includes: [
      "OTF, TTF, and WOFF2 formats",
      "Variable font version",
      "Usage guide with pairing suggestions",
      "Personal and commercial license",
    ],
  },
};

const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const product = slug ? productData[slug] : null;

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background">
        <p className="text-xl text-foreground">Product not found</p>
        <Link to="/" className="mt-4 text-muted-foreground transition-colors hover:text-foreground">
          ← Back to store
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-6 py-8 md:px-8 lg:px-12">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to store
        </Link>

        <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
          {/* Product Image */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <img
              src={product.imageUrl}
              alt={product.productName}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          {/* Product Info */}
          <div className="flex flex-col">
            <p className="text-sm text-muted-foreground">{product.creator}</p>
            <h1 className="mt-1 text-3xl font-bold text-foreground lg:text-4xl">
              {product.productName}
            </h1>

            <div className="mt-4 flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-foreground text-foreground" />
                <span className="text-sm font-medium text-foreground">{product.rating}</span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Download className="h-4 w-4" />
                <span className="text-sm">{product.downloads} downloads</span>
              </div>
            </div>

            <p className="mt-6 leading-relaxed text-muted-foreground">
              {product.description}
            </p>

            <div className="mt-8">
              <span className="text-3xl font-bold text-foreground">{product.price}</span>
            </div>

            <button className="mt-6 w-full rounded-lg bg-primary py-3.5 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 md:w-auto md:px-12">
              Purchase
            </button>

            <div className="mt-10 space-y-6">
              <div>
                <h2 className="mb-3 text-lg font-semibold text-foreground">Details</h2>
                <ul className="space-y-2">
                  {product.details.map((detail, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground" />
                      {detail}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="mb-3 text-lg font-semibold text-foreground">What's included</h2>
                <ul className="space-y-2">
                  {product.includes.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
