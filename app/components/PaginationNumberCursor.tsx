"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Card from "./Card";
import { Post } from "../types/post";

interface Cursor {
    cursor_date: string;
    cursor_id: number;
}

interface PostsResponse {
    posts: Post[];
    page: number;
    total_pages: number;
    total_count: number;
    has_prev: boolean;
    has_next: boolean;
    anchor_cursor: Cursor | null;
    next_cursor: Cursor | null;
}


type PageQuery =
    | { kind: "latest" }
    | { kind: "anchor" | "after" | "before"; cursor: Cursor }
    | { kind: "page"; page: number };

const PER_PAGE = 10;

function readQueryFromUrl(): PageQuery {
    const params = new URLSearchParams(window.location.search);
    const date = params.get("anchor_date");
    const id = Number(params.get("anchor_id"));

    if (date && Number.isInteger(id) && id > 0) {
        return { kind: "anchor", cursor: { cursor_date: date, cursor_id: id } };
    }
    return { kind: "latest" };
}

function writeAnchorToUrl(anchor: Cursor | null) {
    const url = new URL(window.location.href);

    if (anchor) {
        url.searchParams.set("anchor_date", anchor.cursor_date);
        url.searchParams.set("anchor_id", String(anchor.cursor_id));
    } else {
        url.searchParams.delete("anchor_date");
        url.searchParams.delete("anchor_id");
    }

    window.history.replaceState(window.history.state, "", url);
}

async function fetchPosts(query: PageQuery): Promise<PostsResponse> {
    const params = new URLSearchParams({ per_page: String(PER_PAGE) });

    if (query.kind === "page") {
        params.set("page", String(query.page));
    } else if (query.kind !== "latest") {
        params.set(`${query.kind}_date`, query.cursor.cursor_date);
        params.set(`${query.kind}_id`, String(query.cursor.cursor_id));
    }

    const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/posts?${params.toString()}`,
        { cache: "no-store" }
    );

    if (!response.ok) {
        throw new Error("Failed to fetch posts");
    }

    return response.json();
}

export default function PaginationNumberCursor() {
    const [data, setData] = useState<PostsResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const requestId = useRef(0);

    const fetchAndShow = useCallback((query: PageQuery) => {
        const id = ++requestId.current;

        fetchPosts(query).then(
            (result) => {
                if (id !== requestId.current) return;
                setData(result);
                setError(null);
                setIsLoading(false);
                writeAnchorToUrl(result.anchor_cursor);
            },
            (err) => {
                if (id !== requestId.current) return;
                console.error(err);
                setError("Failed to load posts");
                setIsLoading(false);
            }
        );
    }, []);

    const load = (query: PageQuery) => {
        setIsLoading(true);
        fetchAndShow(query);
    };

    useEffect(() => {
        fetchAndShow(readQueryFromUrl());
    }, [fetchAndShow]);

    const currentPage = data?.page ?? 1;
    const totalPages = data?.total_pages ?? 1;

    const goPrevious = () => {
        if (data?.has_prev && data.anchor_cursor) {
            load({ kind: "before", cursor: data.anchor_cursor });
        }
    };

    const goNext = () => {
        if (data?.has_next && data.next_cursor) {
            load({ kind: "after", cursor: data.next_cursor });
        }
    };

    const goToPage = (page: number) => {
        if (page !== currentPage) load({ kind: "page", page });
    };

    const windowSize = Math.min(5, totalPages);
    const firstVisible = Math.max(1, Math.min(currentPage - 2, totalPages - windowSize + 1));
    const visiblePages = Array.from({ length: windowSize }, (_, index) => firstVisible + index);

    const posts = data?.posts ?? [];

    return (
        <div>
            {isLoading && !data ? (
                <p>Loading posts...</p>
            ) : error ? (
                <p>{error}</p>
            ) : posts.length === 0 ? (
                <p>No posts available</p>
            ) : (
                <div className={`w-full ${isLoading ? "opacity-50" : ""}`}>
                    <div className="mx-auto flex max-w-[1300px] flex-col justify-center gap-5 p-5">
                        {posts.map((post) => (
                            <div key={post.id}>
                                <Card post={post} />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="flex justify-center items-center gap-2">
                <button onClick={goPrevious} disabled={!data?.has_prev || isLoading}>
                    Previous
                </button>

                {visiblePages.map((number) => (
                    <button
                        key={number}
                        onClick={() => goToPage(number)}
                        disabled={currentPage === number || isLoading}
                        className={
                            currentPage === number
                                ? "bg-blue-500 text-white px-3 py-2 rounded"
                                : "bg-gray-200 px-3 py-2 rounded"
                        }
                    >
                        {number}
                    </button>
                ))}

                <button onClick={goNext} disabled={!data?.has_next || isLoading}>
                    Next
                </button>
            </div>
        </div>
    );
}
