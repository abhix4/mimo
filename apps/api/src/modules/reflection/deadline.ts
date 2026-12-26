// A late provider response must never advance the conversation after a timeout.
export async function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Request deadline exceeded')), ms);
    })]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
