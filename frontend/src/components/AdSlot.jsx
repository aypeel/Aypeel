const SIZE_CLASSES = {
  banner: "h-24 w-full",
  square: "h-64 w-full",
  inline: "h-32 w-full",
};

export default function AdSlot({ size = "banner", label = "Sponsored", testid = "ad-slot" }) {
  const dim = SIZE_CLASSES[size] || SIZE_CLASSES.inline;
  return (
    <div className={`ad-slot ${dim} flex flex-col items-center justify-center`} data-testid={testid}>
      <span className="uppercase tracking-[0.2em] text-[10px] mb-1">{label}</span>
      <span className="text-xs">Ad space — plug AdSense / Carbon Ads here</span>
    </div>
  );
}
