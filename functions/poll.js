import { getStore } from "@netlify/blobs";

const DEFAULT_VOTES = [0, 0, 0, 0, 0];
const STORE_NAME = "poll-results";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

export default async (request) => {
  const url = new URL(request.url);
  const poll = url.searchParams.get("poll") || "default-poll";
  const store = getStore(STORE_NAME);

  let data = await store.getJSON(poll);
  if (!data || !Array.isArray(data.votes) || data.votes.length !== DEFAULT_VOTES.length) {
    data = { votes: [...DEFAULT_VOTES], total: 0 };
    await store.setJSON(poll, data);
  }

  if (request.method === "GET") {
    return json(data);
  }

  if (request.method === "POST") {
    let body;

    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON body." }, 400);
    }

    const option = Number(body?.option);
    if (!Number.isInteger(option) || option < 0 || option >= data.votes.length) {
      return json({ error: "Invalid option." }, 400);
    }

    data.votes[option] += 1;
    data.total += 1;

    await store.setJSON(poll, data);
    return json(data);
  }

  return json({ error: "Method not allowed." }, 405);
};
