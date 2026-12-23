import { createServerFn } from "@tanstack/react-start";

export const getFeed = createServerFn({ method: "GET" }).handler(async () => {
  const { loadFeed } = await import("@/lib/slot.server");
  return loadFeed();
});

export const getReturnState = createServerFn({ method: "GET" }).handler(async () => {
  const { loadReturn } = await import("@/lib/slot.server");
  return loadReturn();
});

export const confirmReturn = createServerFn({ method: "POST" }).handler(async () => {
  const { confirmReturn: confirm } = await import("@/lib/slot.server");
  return confirm();
});

export const publishPost = createServerFn({ method: "POST" })
  .validator((data: unknown) => {
    const story =
      data && typeof data === "object" && "story" in data && typeof data.story === "string"
        ? data.story
        : "";
    const url =
      data && typeof data === "object" && "url" in data && typeof data.url === "string"
        ? data.url
        : "";
    return { story, url };
  })
  .handler(async ({ data }) => {
    const { createPost } = await import("@/lib/slot.server");
    return createPost(data);
  });

export const getChests = createServerFn({ method: "GET" }).handler(async () => {
  const { loadChests } = await import("@/lib/slot.server");
  return loadChests();
});

export const getChestForm = createServerFn({ method: "GET" }).handler(async () => {
  const { loadChestForm } = await import("@/lib/slot.server");
  return loadChestForm();
});

export const publishChest = createServerFn({ method: "POST" })
  .validator((data: unknown) => {
    const title =
      data && typeof data === "object" && "title" in data && typeof data.title === "string"
        ? data.title
        : "";
    const url =
      data && typeof data === "object" && "url" in data && typeof data.url === "string"
        ? data.url
        : "";
    const description =
      data && typeof data === "object" && "description" in data && typeof data.description === "string"
        ? data.description
        : "";
    return { title, url, description };
  })
  .handler(async ({ data }) => {
    const { createChest } = await import("@/lib/slot.server");
    return createChest(data);
  });

export const getAdminSession = createServerFn({ method: "GET" }).handler(async () => {
  const { getAdminSession: read } = await import("@/lib/session.server");
  return { authed: read() };
});

export const checkAdminPassword = createServerFn({ method: "POST" })
  .validator((data: unknown) => {
    const password =
      data && typeof data === "object" && "password" in data && typeof data.password === "string"
        ? data.password
        : "";
    return { password };
  })
  .handler(async ({ data }) => {
    const { loginAdmin } = await import("@/lib/slot.server");
    return loginAdmin(data.password);
  });

export const getAdmin = createServerFn({ method: "GET" }).handler(async () => {
  const { loadAdmin } = await import("@/lib/slot.server");
  return loadAdmin();
});

export const signOutAdmin = createServerFn({ method: "POST" }).handler(async () => {
  const { logoutAdmin } = await import("@/lib/slot.server");
  return logoutAdmin();
});

export const setPostVisibility = createServerFn({ method: "POST" })
  .validator((data: unknown) => {
    const postId =
      data && typeof data === "object" && "postId" in data && typeof data.postId === "string"
        ? data.postId
        : "";
    return { postId };
  })
  .handler(async ({ data }) => {
    const { togglePost } = await import("@/lib/slot.server");
    return togglePost(data.postId);
  });

export const deleteChest = createServerFn({ method: "POST" })
  .validator((data: unknown) => {
    const chestId =
      data && typeof data === "object" && "chestId" in data && typeof data.chestId === "string"
        ? data.chestId
        : "";
    return { chestId };
  })
  .handler(async ({ data }) => {
    const { deleteChest: remove } = await import("@/lib/slot.server");
    return remove(data.chestId);
  });

export const setChestVisibility = createServerFn({ method: "POST" })
  .validator((data: unknown) => {
    const chestId =
      data && typeof data === "object" && "chestId" in data && typeof data.chestId === "string"
        ? data.chestId
        : "";
    return { chestId };
  })
  .handler(async ({ data }) => {
    const { toggleChest } = await import("@/lib/slot.server");
    return toggleChest(data.chestId);
  });
