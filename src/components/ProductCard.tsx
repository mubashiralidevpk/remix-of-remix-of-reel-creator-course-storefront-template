import { Link } from "react-router-dom";

interface ProductCardProps {
  imageUrl: string;
  productName: string;
  creator: string;
  price: string;
  slug: string;
  badge?: string;
}

const ProductCard = ({ imageUrl, productName, creator, price, slug, badge }: ProductCardProps) => {
  return (
    <Link to={`/product/${slug}`} className="group">
      <div className="overflow-hidden rounded-xl border border-border/40 bg-background p-3 transition-all duration-300 group-hover:border-border group-hover:shadow-lg group-hover:shadow-foreground/5">
        <div className="relative overflow-hidden rounded-lg">
          {badge && (
            <span className="absolute left-3 top-3 z-10 rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background">
              {badge}
            </span>
          )}
          <img
            src={imageUrl}
            alt={productName}
            className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </div>
      </div>
      <div className="mt-3.5 flex items-center justify-between px-1">
        <div>
          <h2 className="text-sm font-medium text-foreground md:text-base">{productName}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{creator}</p>
        </div>
        <span className="rounded-full border border-border/60 px-3 py-1 text-xs font-medium text-muted-foreground">
          {price}
        </span>
      </div>
    </Link>
  );
};

export default ProductCard;
