import { useState } from "react";
import { AppImage } from "@/components/system/app-image";

/**
 * 商品详情图集：主图 + 缩略图切换。
 * 从路由文件拆出，保持原有交互与样式不变。
 */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [activeImg, setActiveImg] = useState(0);

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-border/60 bg-surface shadow-card">
        <AppImage
          src={images[activeImg]}
          alt={name}
          className="aspect-square w-full object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3">
          {images.map((src, i) => (
            <button
              key={src}
              onClick={() => setActiveImg(i)}
              className={`overflow-hidden rounded-xl border-2 transition-colors ${
                i === activeImg ? "border-clay" : "border-transparent"
              }`}
              aria-label={`查看第 ${i + 1} 张图片`}
            >
              <AppImage src={src} alt="" className="size-16 object-cover sm:size-20" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
