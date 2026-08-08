import React, { useRef, useEffect } from "react";
import { Box, TextField } from "@mui/material";

/**
 * Six single-character boxes that behave like one field.
 *
 * Handles the details people expect from an OTP input: focus auto-advances as
 * you type, Backspace on an empty box steps back, arrow keys move between
 * boxes, and pasting a full code from an email fills every box at once.
 *
 * @param {Object} props
 * @param {string} props.value - current code, 0-6 characters
 * @param {(next: string) => void} props.onChange
 * @param {(code: string) => void} [props.onComplete] - fired once all digits are present
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.error]
 * @param {number} [props.length]
 */
export default function OtpInput({ value, onChange, onComplete, disabled, error, length = 6 }) {
  const inputsRef = useRef([]);

  useEffect(() => {
    // Focus the first box when the screen appears.
    inputsRef.current[0]?.focus();
  }, []);

  const handleChange = (index, raw) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    if (!digit) return;

    const chars = value.padEnd(index, " ").split("");
    chars[index] = digit;
    const next = chars.join("").slice(0, length);
    onChange(next);

    if (index < length - 1) inputsRef.current[index + 1]?.focus();
    if (next.length === length && !next.includes(" ")) onComplete?.(next);
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (value[index]) {
        onChange(value.slice(0, index) + value.slice(index + 1));
      } else if (index > 0) {
        onChange(value.slice(0, index - 1) + value.slice(index));
        inputsRef.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  // Let people paste the whole code straight out of the email.
  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    inputsRef.current[Math.min(pasted.length, length - 1)]?.focus();
    if (pasted.length === length) onComplete?.(pasted);
  };

  return (
    <Box sx={{ display: "flex", gap: 1, justifyContent: "center", my: 1 }}>
      {Array.from({ length }).map((_, i) => (
        <TextField
          key={i}
          inputRef={(el) => (inputsRef.current[i] = el)}
          value={value[i] || ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          disabled={disabled}
          error={error}
          inputProps={{
            inputMode: "numeric",
            maxLength: 1,
            autoComplete: i === 0 ? "one-time-code" : "off",
            "aria-label": `Digit ${i + 1} of ${length}`,
            style: { textAlign: "center", fontSize: "1.5rem", fontWeight: 700, padding: "12px 0" },
          }}
          sx={{ width: 48, "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
        />
      ))}
    </Box>
  );
}
