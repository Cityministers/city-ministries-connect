import type { RefObject } from "react";
import type { TextInputInstance } from "react-native";

import { Comments } from "@/components/Comments";
import { addEventComment, listEventComments, removeEventComment } from "@/lib/api.gen";
import { SAMPLE_COMMENTS, type EventItem } from "@/lib/events";
import { eventLimits } from "@/lib/limits";

/** An event's comments, newest first, with the box to add one. */
export function EventComments({
  event,
  inputRef,
  onCount,
}: {
  event: EventItem;
  inputRef: RefObject<TextInputInstance | null>;
  onCount: (count: number) => void;
}) {
  return (
    <Comments
      inputRef={inputRef}
      onCount={onCount}
      of={{
        id: event.id,
        sample: Boolean(event.sample),
        noun: "event",
        path: `/events/${event.id}`,
        reportKind: "comment",
        samples: SAMPLE_COMMENTS,
        max: eventLimits.comment.max,
        list: (id) => listEventComments({ id }).then((r) => r.comments),
        add: (id, body) => addEventComment({ id, body }),
        remove: (id) => removeEventComment({ id }),
      }}
    />
  );
}
