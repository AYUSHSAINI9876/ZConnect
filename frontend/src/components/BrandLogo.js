import React from "react";
import { Box, Typography } from "@mui/material";

/**
 * The ZConnect brand lockup — the "Z" mark plus the wordmark.
 *
 * The mark is inline SVG rather than an <img> so it scales crisply, inherits
 * layout without a network request, and keeps the exact same geometry as
 * public/favicon.svg (tab icon and in-app logo stay identical).
 *
 * @param {Object} props
 * @param {number} [props.size] - mark height in px; the wordmark scales with it
 * @param {boolean} [props.showText] - render the "ZConnect" wordmark
 * @param {boolean} [props.gradientText] - paint the wordmark with the brand gradient
 * @param {function} [props.onClick] - makes the lockup act as a button
 * @param {Object} [props.sx] - extra styles for the wrapper
 */
export default function BrandLogo({
  size = 36,
  showText = true,
  gradientText = true,
  onClick,
  sx = {},
}) {
  return (
    <Box
      onClick={onClick}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: `${Math.round(size * 0.3)}px`,
        cursor: onClick ? "pointer" : "default",
        userSelect: "none",
        ...sx,
      }}
    >
      <Box
        component="svg"
        viewBox="0 0 64 64"
        role="img"
        aria-label="ZConnect"
        sx={{ width: size, height: size, flexShrink: 0, display: "block" }}
      >
        <defs>
          {/* Unique id per size so multiple logos on one page don't collide */}
          <linearGradient id={`zc-grad-${size}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0b5cff" />
            <stop offset="1" stopColor="#00d2ff" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="14" fill={`url(#zc-grad-${size})`} />
        <path
          d="M18.5 18.5h27a3.2 3.2 0 0 1 2.5 5.2L29.7 45.5H45.5a3.2 3.2 0 0 1 0 6.4h-27a3.2 3.2 0 0 1-2.5-5.2L34.3 25H18.5a3.2 3.2 0 0 1 0-6.5z"
          fill="#fff"
        />
      </Box>

      {showText && (
        <Typography
          component="span"
          sx={{
            fontSize: `${size * 0.62}px`,
            fontWeight: 800,
            letterSpacing: "-0.02em",
            lineHeight: 1,
            ...(gradientText
              ? {
                  background: "linear-gradient(to right, #0b5cff, #00d2ff)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }
              : { color: "text.primary" }),
          }}
        >
          ZConnect
        </Typography>
      )}
    </Box>
  );
}
