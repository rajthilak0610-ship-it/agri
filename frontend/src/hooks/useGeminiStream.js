import { useState, useCallback } from "react";

export function useGeminiStream() {
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const run = useCallback(async (serviceCall) => {
    setOutput("");
    setError(null);
    setLoading(true);
    setDone(false);
    try {
      await serviceCall((text) => {
        setOutput(text);
      });
      setDone(true);
    } catch (err) {
      setError("AI is temporarily retrying. Please try again.");
      console.error("[useGeminiStream]", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = () => {
    setOutput("");
    setError(null);
    setDone(false);
  };

  return { output, loading, error, done, run, reset, setOutput };
}
