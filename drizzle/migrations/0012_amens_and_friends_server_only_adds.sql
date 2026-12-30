DROP POLICY "Members give their own amens" ON public.member_amens;
DROP POLICY "Members ask to be friends" ON public.friend_requests;
-- An Amen or a friend request is added only by the server, after it checks for a block either way.
REVOKE INSERT ON public.member_amens FROM authenticated;
REVOKE INSERT ON public.friend_requests FROM authenticated;