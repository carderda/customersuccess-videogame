import type { Warmth } from "../domain/types";
import type { MoveKind } from "../engine/moves";

/**
 * How people answer the CSM's move, the week after it (P2-M4-08). Written per school × move × how the person
 * the move targets feels that week, so a reaction always agrees with their arc. Escalations are answered by the
 * signer (or, with no signer on file, the champion), in their own voice. Invented words only (docs/DATA.md).
 */
export const reactions: Readonly<Record<string, Readonly<Record<MoveKind, Readonly<Record<Warmth, string>>>>>> = {
  "kestrel-bay": {
    "check-in": {
      cool: "Twenty minutes I didn't have. You asked good questions, but I'm still marking essays at night.",
      mixed: "Thursday worked. Bring the 11th-grade rubric next time, not the sample one.",
      warm: "That helped. Seeing it mark one of my own essays did more than any demo.",
    },
    training: {
      cool: "Another after-school session in report season. Half of us didn't go.",
      mixed: "The training was fine. The quiz part sank in; the essay part didn't.",
      warm: "Good session. A few of us stayed after to set up our own rubrics.",
    },
    guide: {
      cool: "Got the guide. It's for a different grade level than mine.",
      mixed: "Skimmed the guide. Bookmarked it for after report cards.",
      warm: "The guide was short and it worked. Passed it round the English team.",
    },
    escalate: {
      cool: "My staff say you went over their heads. Talk to them before you come to me.",
      mixed: "Thanks for flagging it. I'll want usage numbers before January.",
      warm: "Good to hear it straight from you. Send me a usage update and we'll talk renewal.",
    },
    wait: {
      cool: "Nobody from your side this week. The essay problem hasn't gone away.",
      mixed: "Quiet week. We kept doing quizzes on it and essays by hand.",
      warm: "Didn't need anything this week. It's just part of how we mark now.",
    },
  },
  "harlow-grove": {
    "check-in": {
      cool: "The call dropped twice. That's the problem, really.",
      mixed: "Good to talk. We need it to work when the internet doesn't.",
      warm: "You listened about the uploads. That's more than last year's vendor did.",
    },
    training: {
      cool: "The training was streamed. Half the staff couldn't load it.",
      mixed: "The offline part of the training was useful. The rest assumed fast internet.",
      warm: "We ran the training from the library on the good connection. It landed.",
    },
    guide: {
      cool: "The guide is a video. Not great out here.",
      mixed: "The offline-upload guide made sense. We'll try it next week.",
      warm: "Printed the offline guide for the staffroom. Uploads finally go through overnight.",
    },
    escalate: {
      cool: "I hear about the outages from my staff every day. I don't need it from you too.",
      mixed: "I want a plan for the outages before I sign anything.",
      warm: "Thank you for being straight with me. I'd like to keep the contract going.",
    },
    wait: {
      cool: "Another outage, and nobody checked in.",
      mixed: "Nothing new from us. Same upload trouble on Tuesday.",
      warm: "A good week, actually. The upload fix seems to be holding.",
    },
  },
  "banksia-heights": {
    "check-in": {
      cool: "Fine, but nothing's changed on our side.",
      mixed: "Useful chat. The science team keeps asking about the demo.",
      warm: "Thanks for the time. Kofi wants to bring the science head next time.",
    },
    training: {
      cool: "We've had the training. We need it to fit our timetable instead.",
      mixed: "Training was decent. More departments would come if it were in a free period.",
      warm: "Great session. The science department wants the same one.",
    },
    guide: {
      cool: "We have three guides already. Nobody reads them.",
      mixed: "Forwarded the guide to the new staff.",
      warm: "The guide answered the questions the new teachers kept asking me.",
    },
    escalate: {
      cool: "Why has this come to me? Things seemed fine at the staff level.",
      mixed: "Happy to talk, after the budget meeting.",
      warm: "Useful update. What would it cost to add the science department?",
    },
    wait: {
      cool: "Quiet week. A couple of us went back to paper for feedback.",
      mixed: "Nothing to report. Steady.",
      warm: "All good here. More of the staff are on it without being asked.",
    },
  },
  "wattle-creek": {
    "check-in": {
      cool: "Our students are spread over three counties. A check-in won't fix sync.",
      mixed: "Good call. Can you tell us when offline sync gets fixed?",
      warm: "Thanks for checking in. Offline sync has been fine this week.",
    },
    training: {
      cool: "A live training doesn't suit a virtual school with students in every time zone.",
      mixed: "The recorded training worked better for us than the live one would have.",
      warm: "Shared the training with the sister school. They want access too.",
    },
    guide: {
      cool: "The guide assumes students are in a classroom. Ours aren't.",
      mixed: "The sync guide helped some families. Not the ones on satellite.",
      warm: "The offline guide went out to families. Fewer lost submissions this week.",
    },
    escalate: {
      cool: "I wasn't expecting this. I thought we were managing.",
      mixed: "Show me the sync numbers before the March renewal.",
      warm: "Thanks for the heads-up. I'm open to talking about the sister school.",
    },
    wait: {
      cool: "A week of failed syncs and no word from you.",
      mixed: "Same as usual: most submissions synced, a few didn't.",
      warm: "Smooth week. Students are syncing before the bus without being told.",
    },
  },
  "north-point": {
    "check-in": {
      cool: "We're a small center. Meetings cost us tutoring time.",
      mixed: "Quick and useful. Spring is busy; let's talk about the second center then.",
      warm: "Good to talk. We'll want this at the new center in spring.",
    },
    training: {
      cool: "Our tutors are part-time. A training is hard to staff.",
      mixed: "Two tutors came. They liked the quiz tools.",
      warm: "All the tutors came. They're asking for logins for the new center.",
    },
    guide: {
      cool: "Didn't get to the guide.",
      mixed: "Read the guide. Handy for new tutors.",
      warm: "Used the guide to onboard two new tutors in an afternoon.",
    },
    escalate: {
      cool: "There's no one above me to escalate to. It's me.",
      mixed: "I sign for us. Happy to talk renewal in the summer.",
      warm: "I'm the one who signs. Put me down for the second center too.",
    },
    wait: {
      cool: "Didn't hear from you. That's fine, I suppose.",
      mixed: "Ordinary week. Nothing to report.",
      warm: "Busy week, all on the platform. No complaints.",
    },
  },
  "red-gum": {
    "check-in": {
      cool: "Honestly, I'm not sure who owns this contract here.",
      mixed: "Good chat. I'll find out who signs before you ask again.",
      warm: "Thanks. I'll introduce you to whoever handles our contracts.",
    },
    training: {
      cool: "The internet out here couldn't carry the training.",
      mixed: "We watched the training later. Bits of it stuck.",
      warm: "Training was good. The tutors are trying AI feedback now.",
    },
    guide: {
      cool: "Didn't open it. We're stretched.",
      mixed: "The guide's pinned in the office.",
      warm: "Followed the guide step by step. It worked first time.",
    },
    escalate: {
      cool: "Escalate to who? We don't have anyone like that.",
      mixed: "I asked around about the contract. Still no clear answer.",
      warm: "Found out our director signs. She'll take a call.",
    },
    wait: {
      cool: "Quiet week. Not much use of it either.",
      mixed: "Nothing new.",
      warm: "A good week. The tutors used it without me reminding them.",
    },
  },
};
