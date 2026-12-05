import {
  Children,
  isValidElement,
  type ComponentProps,
  type ReactNode,
} from "react";
import type { Components } from "hast-util-to-jsx-runtime";
import { BlogCodeBlock } from "@/components/blog-code-block";
import { BlogImage } from "@/components/blog-image";
import { BlogMermaid } from "@/components/blog-mermaid";
import { imageDimensions } from "@/lib/image-dimensions";
import styles from "../blog/[year]/[month]/[day]/[slug]/page.module.css";

// The blog's element map, trimmed to what a dossier body uses. The styles are
// the blog's own (the shell is shared), so a heading, a code card or a table
// look the same on both. The chart figures are not here: they arrive as ready
// markup from the rehype plugin and are styled by dossier.module.css.

const isOutbound = (href?: string) =>
  /^https?:\/\//i.test(href ?? "") &&
  !/^https?:\/\/(www\.)?kud\.io(\/|$)/i.test(href ?? "");

const isTextual = (children: ReactNode) =>
  Children.toArray(children).every(
    (child) =>
      typeof child === "string" ||
      typeof child === "number" ||
      (isValidElement(child) &&
        typeof child.type === "string" &&
        child.type !== "img"),
  );

const anchored = (Tag: "h2" | "h3" | "h4") => {
  const Heading = ({ id, children, ...rest }: ComponentProps<"h2">) => (
    <Tag id={id} {...rest}>
      {id ? (
        <a href={`#${id}`} className={styles.anchor}>
          {children}
        </a>
      ) : (
        children
      )}
    </Tag>
  );
  Heading.displayName = `Anchored(${Tag})`;
  return Heading;
};

export const components = {
  h1: anchored("h2"),
  h2: anchored("h2"),
  h3: anchored("h3"),
  h4: anchored("h4"),
  div: ({ children, ...rest }) => {
    const source =
      (rest as { "data-mermaid-source"?: string })["data-mermaid-source"] ??
      (rest as { dataMermaidSource?: string }).dataMermaidSource;
    return source === undefined ? (
      <div {...rest}>{children}</div>
    ) : (
      <BlogMermaid source={source} styles={styles} />
    );
  },
  pre: ({ children, ...rest }) => (
    <BlogCodeBlock
      styles={styles}
      language={(rest as { "data-lang"?: string })["data-lang"]}
    >
      {children}
    </BlogCodeBlock>
  ),
  a: ({ href, children, ...rest }) => (
    <a
      href={href}
      {...(href?.startsWith("http")
        ? { target: "_blank", rel: "noreferrer noopener" }
        : {})}
      {...rest}
    >
      {children}
      {isOutbound(href) && isTextual(children) ? (
        <>
          {"⁠"}
          <span className={styles.outbound} aria-hidden>
            ↗
          </span>
        </>
      ) : null}
    </a>
  ),
  table: (props) => (
    <div className={styles.tableScroll}>
      <table {...props} />
    </div>
  ),
  // A figure's own stills and poster are plain images: the zoom frame is for body pictures, and an
  // illustration's pictures sit on a stage of their own (data-still and data-poster mark them in figure.ts).
  img: ({ alt, ...props }) =>
    (props as { "data-still"?: string })["data-still"] !== undefined ||
    (props as { "data-poster"?: string })["data-poster"] !== undefined ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img {...props} alt={alt} />
    ) : (
      <BlogImage
        {...props}
        alt={alt}
        dimensions={
          typeof props.src === "string" ? imageDimensions(props.src) : null
        }
        styles={styles}
      />
    ),
} satisfies Partial<Components>;
