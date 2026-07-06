import { useCallback, useEffect, useRef, useState } from "react";

export function useChatScroll(messageCount: number, isStreaming: boolean) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);
  const autoScrollRef = useRef(true);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    bottomRef.current?.scrollIntoView({ behavior, block: "end" });
  }, []);

  useEffect(() => {
    if (!autoScrollRef.current) {
      return;
    }

    scrollToBottom(isStreaming ? "auto" : "smooth");
  }, [messageCount, isStreaming, scrollToBottom]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    function handleScroll() {
      if (!container) {
        return;
      }

      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      const nearBottom = distanceFromBottom < 120;
      autoScrollRef.current = nearBottom;
      setShowJumpToLatest(!nearBottom);
    }

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  function jumpToLatest() {
    autoScrollRef.current = true;
    setShowJumpToLatest(false);
    scrollToBottom();
  }

  return {
    containerRef,
    bottomRef,
    showJumpToLatest,
    jumpToLatest,
  };
}
