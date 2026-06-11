"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

interface CommentNode {
  id: string;
  body: string;
  createdAt: string;
  user: { username: string | null; name: string | null };
  replies?: CommentNode[];
}

export function Discussion({ slug }: { slug: string }) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["comments", slug],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${slug}/comments`);
      return res.json() as Promise<{ comments: CommentNode[] }>;
    },
  });

  const post = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/markets/${slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) throw new Error("Failed to post");
      return res.json();
    },
    onSuccess: () => {
      setBody("");
      queryClient.invalidateQueries({ queryKey: ["comments", slug] });
    },
  });

  return (
    <div className="space-y-4">
      {session ? (
        <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
          <Textarea
            placeholder="Share your analysis..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="accent"
              disabled={!body.trim() || post.isPending}
              onClick={() => post.mutate()}
            >
              {post.isPending ? "Posting..." : "Post"}
            </Button>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
          Sign in to join the discussion.
        </p>
      )}

      {isLoading && <div className="h-24 animate-pulse rounded-xl bg-surface" />}

      {data?.comments.map((c) => (
        <div key={c.id} className="rounded-xl border border-border bg-surface p-4">
          <div className="mb-1.5 flex items-center gap-2 text-sm">
            <span className="font-medium">@{c.user.username ?? c.user.name ?? "anon"}</span>
            <span className="text-xs text-muted">
              {new Date(c.createdAt).toLocaleDateString()}
            </span>
          </div>
          <p className="text-sm text-foreground/90 leading-relaxed">{c.body}</p>
          {c.replies && c.replies.length > 0 && (
            <div className="mt-3 space-y-3 border-l-2 border-border pl-4">
              {c.replies.map((r) => (
                <div key={r.id}>
                  <div className="mb-1 flex items-center gap-2 text-sm">
                    <span className="font-medium">
                      @{r.user.username ?? r.user.name ?? "anon"}
                    </span>
                    <span className="text-xs text-muted">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/90">{r.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      {data?.comments.length === 0 && (
        <p className="py-8 text-center text-sm text-muted">No comments yet.</p>
      )}
    </div>
  );
}
