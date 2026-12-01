/* =============================================================================
   BOOTS & BOOZE — SOCIAL PROGRESS REPORT
   Edit this file only. Do not change index.html, report.js, or report.css.

   The page draws itself from the values below.

   NUMBERS
     Bare number, no quotes:   114586
     Not recorded yet:         null      → the page shows Pending
     Do not type a guess, a sample, or 0 unless the real count is zero.

   DATES AND SENTENCES
     In quotes:                "October 30, 2026"
     Not written yet:          ""        → a date range shows Pending

   PERCENT CHANGE
     You do not enter it. Once postHalt.views is a number, the page computes
     the change from postingPeriod.views and redraws the bars.

   TOKENS you can use inside any sentence:
     {{postingViews}}  {{postHaltViews}}  {{changeSentence}}
     {{postingRange}}  {{postHaltRange}}
     {{client}}  {{audience}}  {{author}}  {{studio}}  {{place}}  {{platform}}
     {{handoffFirm}}  {{handoffDate}}  {{followUpDate}}
     A token whose value is null or blank shows Pending. It never invents a number.

   LINES FOR YOU TO REPLACE start with [Brian:
     They show on the page with a gold "For Brian" tag until you rewrite them.

   AFTER SAVING, refresh /bbnovember/
   ============================================================================= */

window.BBREPORT_DATA = {

  studio: "Chalant Creative",
  client: "Boots & Booze",
  audience: "Sherry and David",
  author: "Brian Moore",
  authorRole: "Social media manager",
  place: "Dallas",
  platform: "Instagram",

  /* When Nativz took over direction, and when the second view count is expected. */
  handoffFirm: "Nativz",
  handoffDate: "October 30, 2026",
  followUpDate: "November 29, 2026",

  hero: {
    kicker: "For {{audience}}",
    /* Shown while postHalt.views is null. */
    dekPending: "The first window is the thirty days Chalant was posting to the {{client}} {{platform}}. The second is the thirty days when {{handoffFirm}} took over, and it is not in yet.",
    /* Shown once both view totals are numbers. {{changeSentence}} is computed. */
    dekComplete: ""
  },

  /*
    Both windows use the same extra fields. Leave every one null until you
    have the real count. Do not type a sample.

    viewsFromFollowers / viewsFromNonFollowers
      View counts. Both are required before a split is drawn from counts.
      One side alone does not imply the other is zero.
    viewsShareFollowers / viewsShareNonFollowers
      Share of views, as a percentage, when Insights gave a percent and not a count.
      Example of the shape: 45.7 means 45.7%. The page labels these "share of views"
      and does not turn them into a count.
    reachedFollowers / reachedNonFollowers
      Accounts reached. Both counts are required before that split is drawn.
    posts
      Posts in the window.
    avgViewsPerPost
      Type the average, or leave it null. If it is null, posts and views are
      both numbers, posts is not zero, and averageFromWindowTotal is not false,
      the page divides THIS window's views by THIS window's posts. It never
      uses the other window.
    averageFromWindowTotal
      Set false when the average must not be the window total divided by posts.
    avgNote
      A sentence shown under that window's average.
  */
  postingPeriod: {
    label: "While Chalant was posting",
    span: "30 days",
    views: 114586,
    start: "October 1, 2026",
    end: "October 30, 2026",
    /* Instagram Insights, Last 30 days, read October 31, 2026.
       Shares only. Insights did not give follower and non-follower counts. */
    viewsFromFollowers: null,
    viewsFromNonFollowers: null,
    viewsShareFollowers: 45.7,
    viewsShareNonFollowers: 54.3,
    reachedFollowers: null,
    reachedNonFollowers: null,
    viewers: 22459,
    interactions: 3268,
    interactionShareNonFollowers: 20.5,
    accountsEngaged: 651,
    profileVisits: 5346,
    linkTaps: 288,
    viewsByFormat: [
      { label: "Reels", share: 47.8 },
      { label: "Stories", share: 37.6 },
      { label: "Posts", share: 14.7 }
    ],
    topPosts: [
      { date: "Sep 23", label: "Blueprint reel", views: 5520 }
    ],
    /* 3,821 is the average of the 9 reels still on the account:
       1,206; 5,035; 1,736; 4,233; 2,937; 3,847; 4,508; 5,370; 5,520.
       Those nine are not listed on the page. Do not divide 114,586 by 9. */
    posts: 9,
    avgViewsPerPost: 3821,
    /* Median of the same 9 reels. Sorted, the middle value is 4,233. */
    medianViewsPerPost: 4233,
    averageFromWindowTotal: false,
    avgNote: ""
  },

  /* Oct 31–Nov 29 window, Instagram custom range.
     Average 1,013 and median 839 are the verified figures for 24 feed posts.
     averageFromWindowTotal is false, so the page uses those figures
     instead of dividing the window view total by the post count. */
  postHalt: {
    label: "When Nativz took over",
    span: "30 days",
    views: 39959,
    start: "October 31, 2026",
    end: "November 29, 2026",
    viewsFromFollowers: 24481,
    viewsFromNonFollowers: 15476,
    viewsShareFollowers: 61.3,
    viewsShareNonFollowers: 38.7,
    /* Instagram’s own comparison to the prior 30 days, ending October 28. */
    instagramFollowerChange: -53.6,
    /* Hero uses Instagram's reported view change, not the rounded arithmetic of the two totals. */
    instagramViewsChange: -65.3,
    instagramNonFollowerChange: -75.2,
    reachedFollowers: null,
    reachedNonFollowers: null,
    viewers: 6064,
    interactions: 1367,
    interactionShareNonFollowers: 14.9,
    accountsEngaged: 262,
    profileVisits: 1709,
    linkTaps: 115,
    viewsByFormat: [
      { label: "Reels", viewsLabel: "11K", weight: 11 },
      { label: "Stories", viewsLabel: "15K", weight: 15 },
      { label: "Posts", viewsLabel: "14K", weight: 14 },
      { label: "Live", viewsLabel: "0", weight: 0 }
    ],
    topPosts: [
      { date: "Nov 18", label: "DJ Sofii G flyer", viewsLabel: "3.5K" }
    ],
    topPostsNote: "These views came largely from DJ Sofii G's audience through post collaboration, a good strategy when content isn't landing on its own.",
    posts: 24,
    avgViewsPerPost: 1013,
    medianViewsPerPost: 839,
    averageFromWindowTotal: false,
    avgNote: ""
  },

  /*
    Account-level figures, not split by window.
    followers is the account total, with the date it was read.
    avgViewsPerPost here is used only when both windows above are still empty.
    Prefer the avgViewsPerPost field on each window.
    topPosts stays null, or becomes a list of real posts only:
      topPosts: [
        { label: "The real post title", views: null }
      ]
    A blank label together with null views is skipped. Do not leave a sample row.
  */
  metrics: {
    /* Account readings. The difference is not assigned to either window. */
    followerReadings: [
      { date: "September 18, 2026", count: 150, label: "Sept 18 · Chalant takes over" },
      { date: "October 31, 2026", count: 648, label: "Oct 31 · Nativz takes over" },
      { date: "November 29, 2026", count: 750, label: "Nov 29 · One month under Nativz" }
    ],
    followersNote: "With no management, the account had grown to 150 followers. Under Nativz, it grew by 102.",
    growthBars: [
      { who: "Chalant", dates: "Sep 18 \u2013 Oct 30" },
      { who: "Nativz", dates: "Oct 31 \u2013 Nov 29" }
    ],
    growthNote: "Note: Follower growth covers each full management period, not the 30-day windows used elsewhere in this report. Chalant's period ran 42 days, about two weeks longer than Nativz's first month.",
    avgViewsPerPost: null,
    averageFrequencyNote: "Posting frequency increased under Nativz. They posted 24 times in 30 days, up from Chalant's 17, yet views per post fell. More posts reaching fewer people means the content itself isn't connecting, not a lack of volume.",
    topPosts: null
  },

  comparison: {
    kicker: "Comparison",
    notePending: "Bar length follows the recorded view total. The window that is still open has no bar, so it is not read as zero.",
    noteComplete: "That's roughly two-thirds of the account's views gone."
  },

  engagement: {
    title: "Engagement & Traffic",
    note: ""
  },

  reach: {
    kicker: "Reach",
    title: "Followers vs non\u2011followers",
    dek: "",
    ratioCaption: "",
    calloutLabel: "Why it matters",
    callout: "Reaching people who do not already follow the account is one of the most important drivers of growth. That is where new followers, and new customers, come from. Non-follower views were {{postingNonFollowerAbout}} under Chalant, and {{postHaltNonFollowerViews}} under Nativz. This explains the fall-off in account growth.",
    ratioFell: "47%"
  },

  formatCallout: "Reels matter most. They're the main format Instagram uses to test content on new audiences. Fewer Reels views means the content isn't landing\u2026 or passing the test, and that's a big reason reach and views fell.",

  /*
    Two claims Nativz has stated. Edit the sentences here.
    The 1 billion figure is their claim, not a Chalant measurement.
    A line that starts with [Brian: shows as a draft note until you replace it.
  */
  claims: {
    kicker: "Two claims",
    title: "On views and revenue.",
    paragraphs: [
      "{{handoffFirm}} has said that views do not equal revenue. That is fair. Views alone are not sales. Reach is what puts the bar in front of new customers in the first place.",
      "{{handoffFirm}} promotes having generated 1 billion views.",
      "Set side by side, the two claims leave a question that is reasonable to ask."
    ],
    questionLabel: "Worth asking",
    question: "If views do not equal revenue, which client was {{handoffFirm}}'s top-performing video for, and how much revenue did it generate?"
  },

  narrative: {
    kicker: "Notes",
    title: "",
    paragraphs: [
      "Some of Chalant's early growth was likely helped by the buzz around a new Deep Ellum opening, and a dip after an opening is normal. But this drop is extreme and, frankly, warrants concern. The sharpest fall came from non-followers, down 75.2%, which means Instagram stopped showing the content to new people. That comes down to the content, not the calendar. With the scratch kitchen just open and another concept on the way, the account should still be growing at the same pace.",
      "To their credit, Nativz keeps a cohesive look across the content. However, the numbers above show how the audience is responding to it. Full-service agencies often optimize for different KPIs than pure organic social media managers. I'd urge you to ask them directly how their content is driving reservations, walk-ins, events, and revenue."
    ],
    closing: [
      "I want to thank Sherry and David for honoring this contract. Most people in this industry wouldn't have kept their word after hiring a full service firm like Nativz.",
      "This contract gave me the proof I needed to start my business and land new clients, which I've done as a direct result of the opportunity you gave me. I'll always be thankful for that.",
      "I hope you'll use these metrics as leverage to demand better content and better results from Nativz, and ask for a plan to reverse these numbers, especially the drop in discovery."
    ]
  },

  ahead: {
    title: "What happens next",
    paragraphs: [
      "As our contract winds down, I'd advise that my remaining time would add more value creating original reels than just filming events.",
      "Since I was told to stop posting, I'm happy to shoot extra days without billing add-ons, as long as it's part of Chalant's original content strategy.",
      "I haven't had the chance to produce any of my original B&B concepts yet. Everything so far has been requested or existing footage cut into content, and it still performed well. I've been waiting on the buildout to finish, and I have multiple reels written and ready to shoot that don't depend on outside talent, with 2\u20133 weeks left under our contract.",
      "If Nativz is going to handle all of the kitchen and bar content/reels, I'm happy to hire someone to cover the Rumple Party, billed as an add-on per our contract."
    ]
  },

  nextSteps: {
    kicker: "Next",
    title: "What happens next.",
    /* Delete a line by removing it. An empty list shows Pending. */
    items: []
  },

  contact: {
    email: "",
    phone: "",
    note: ""
  },

  /* Footnote. The page picks one from whether the post-halt total is in. */
  sourcePending: "Instagram views. The thirty days when {{handoffFirm}} took over are still open. That total is expected around {{followUpDate}}.",
  sourceComplete: "These numbers were pulled directly from Instagram analytics. Feel free to compare this report to Instagram's numbers. Please note that when Nativz took over, they deleted 8 of my 17 posts. I can provide the retroactive report upon request."
};
