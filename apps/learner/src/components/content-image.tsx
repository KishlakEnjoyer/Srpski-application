import type { Illustration } from "@srpski/types";
import { useData } from "./common";

export function ContentImage({
  image,
  className,
}: {
  image: Illustration;
  className?: string;
}) {
  const { locale } = useData().settings;
  return (
    <img
      alt={image.alt[locale]}
      src={`${import.meta.env.BASE_URL}media/${image.file}`}
      className={className}
      loading="lazy"
      decoding="async"
    />
  );
}
