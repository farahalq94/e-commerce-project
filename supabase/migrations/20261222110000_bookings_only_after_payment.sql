-- Apply once the website with Tap checkout is live: from here on, only a confirmed payment can book a class.
drop policy "Own bookings: insert" on public.bookings;
