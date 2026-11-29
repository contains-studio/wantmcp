import { Form, useNavigation } from "react-router";
import { Time } from "./Time";

/**
 * The frame both invitation screens share (an /invite/<token> link, and a list's own address opened by the person it
 * was shared with): one calm card, "Invitation" above the heading, so the two read as one product.
 */
export function InvitationFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap grid place-items-center py-12">
      <div className="card w-full max-w-md p-6 text-center break-words sm:p-8">
        <p className="eyebrow">Invitation</p>
        {children}
      </div>
    </div>
  );
}

/**
 * A list's address, opened by a signed-in person it was shared with who hasn't accepted yet (owner's report, 29 Nov
 * 2026: it said "Nothing here"). Its name, who invited them and when, and one button. A real form post, so it works
 * before the page is live; the list's route accepts and comes back to the same address, which then shows the list.
 */
export function ListInvitation({
  invite,
}: {
  invite: {
    list: { id: string; title: string; owner_handle: string };
    invited_at: string;
  };
}) {
  const nav = useNavigation();
  const busy =
    nav.state !== "idle" && nav.formData?.get("intent") === "accept-invite";
  return (
    <InvitationFrame>
      <h1 className="serif mt-2 text-[2rem] leading-tight">
        {invite.list.title}
      </h1>
      <p className="mt-3 text-ink-2">
        @{invite.list.owner_handle} invited you to this list{" "}
        <Time ts={invite.invited_at} />.
      </p>
      <Form method="post" className="mt-6 grid">
        <input type="hidden" name="intent" value="accept-invite" />
        <button className="btn btn-want" disabled={busy}>
          {busy ? "Opening…" : "Accept and open the list"}
        </button>
      </Form>
    </InvitationFrame>
  );
}
