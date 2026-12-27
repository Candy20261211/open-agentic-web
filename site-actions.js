// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method of App.page (app.js), so the assistant and the page's own
// forms share one set of rules. Operations return {ok: false, reason, field} when they
// refuse input, before changing anything. A throw is reported as "unknown".
// app.js is imported by the same URL index.html uses, so there is one page state.
import { App } from "./app.js";

const DAYS = { type: "integer", minimum: 1, maximum: 7 };

/**
 * Describes the tool library's operations as actions the agents can call.
 *
 * Reads and reversible writes run at once; the three operations that change what is
 * on the shelf or hand money over (reserving a hold, marking a pickup, marking a
 * return and its refund) are irreversible, so the runtime asks the visitor first.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.searchToolsAction());
    actions.register(SiteActions.quoteHoldAction());
    actions.register(SiteActions.lookUpHoldAction());
    actions.register(SiteActions.addToBasketAction());
    actions.register(SiteActions.removeFromBasketAction());
    actions.register(SiteActions.confirmHoldAction());
    actions.register(SiteActions.markPickedUpAction());
    actions.register(SiteActions.markReturnedAction());
  }

  /** Read the catalog, the hold basket, the latest hold and the page's facts. */
  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read the tool catalog with today's availability, the current hold basket with its version and total, the latest hold made on this page, and the library's hours, address, phone and lending rules. Call it before answering about tools, prices, opening hours or the basket, and again in each turn that needs them: the visitor can also use the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  /** Search the catalog by words, category or availability. */
  static searchToolsAction() {
    return {
      name: "search_tools",
      description: "Search the tool shelf by words (name, category, what is in the box), by category, or for tools available right now. Returns the matching tools with their daily fee, refundable deposit and how many are on the shelf. Read-only. Call website_get_site_state first when you need today's pickup dates.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          query: {
            type: "string",
            maxLength: 80,
            description: "Words to match, such as drill, ladder or sewing. Leave out to list all tools.",
          },
          category: {
            type: "string",
            enum: App.page.categories(),
            description: "One category, from website_get_site_state. Leave out for all categories.",
          },
          availableOnly: {
            type: "boolean",
            description: "True to list only tools that are on the shelf right now.",
          },
        },
      },
      execute: SiteActions.searchTools,
    };
  }

  static searchTools(args) {
    return App.page.searchTools(args);
  }

  /** Quote the fee, deposit and due date for one tool and a number of days. */
  static quoteHoldAction() {
    return {
      name: "quote_hold",
      description: "Quote one tool for a number of days and a pickup date: daily fee, loan fee, refundable deposit, total at pickup, and the due date. Read-only; it does not add the tool to the hold. Call website_get_site_state first for a valid pickup date.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["toolId", "days", "pickupDate"],
        properties: {
          toolId: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Tool id from website_get_site_state or website_search_tools.",
          },
          days: {
            ...DAYS,
            description: "How many days to borrow the tool, 1 to 7.",
          },
          pickupDate: {
            type: "string",
            format: "date",
            description: "Pickup date as YYYY-MM-DD, one of website_get_site_state's pickupDates (today through 6 days ahead).",
          },
        },
      },
      execute: SiteActions.quoteHold,
    };
  }

  static quoteHold(args) {
    return App.page.quoteHold(args);
  }

  /** Look up a hold by its code and the last name on it. */
  static lookUpHoldAction() {
    return {
      name: "look_up_hold",
      description: "Look up a hold by its code (like AS-4T9M) and the last name on it. Returns its status, items, pickup and due dates, and the deposit and late fee for a return today. Read-only. The visitor must give both the code and the last name.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["code", "lastName"],
        properties: {
          code: {
            type: "string",
            minLength: 4,
            maxLength: 12,
            description: "The hold code from the receipt, like AS-4T9M.",
          },
          lastName: {
            type: "string",
            minLength: 2,
            maxLength: 60,
            description: "The last name the hold was made under.",
          },
        },
      },
      execute: SiteActions.lookUpHold,
    };
  }

  static lookUpHold(args) {
    return App.page.lookUpHold(args);
  }

  /** Add a tool to the hold basket (reversible on the page). */
  static addToBasketAction() {
    return {
      name: "add_to_basket",
      description: "Add a tool and a number of days to the hold basket. Call it only when the visitor asks. The visitor can remove it on the page. Returns the updated basket with its new version. It does not reserve anything: call website_confirm_hold for that.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["toolId", "days"],
        properties: {
          toolId: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Tool id from website_get_site_state or website_search_tools.",
          },
          days: {
            ...DAYS,
            description: "How many days to borrow the tool, 1 to 7.",
          },
        },
      },
      execute: SiteActions.addToBasket,
    };
  }

  static addToBasket(args) {
    return App.page.addToBasket(args.toolId, args.days);
  }

  /** Remove a tool from the hold basket (reversible). */
  static removeFromBasketAction() {
    return {
      name: "remove_from_basket",
      description: "Remove one tool from the hold basket. Call it only when the visitor asks. Returns the updated basket with its new version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["toolId"],
        properties: {
          toolId: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "The tool id to remove from the basket.",
          },
        },
      },
      execute: SiteActions.removeFromBasket,
    };
  }

  static removeFromBasket(args) {
    return App.page.removeFromBasket(args.toolId);
  }

  /** Reserve the basket as a hold (irreversible: takes units off the shelf). */
  static confirmHoldAction() {
    return {
      name: "confirm_hold",
      description: "Reserve the tools in the hold basket as a hold. First ask for the visitor's name, their email and a pickup date. In the turn you call it, first call website_get_site_state and wait for its result: this needs the basket's current version and total, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion or expectedTotalCents. Returns the hold receipt with its code.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["visitorName", "email", "pickupDate", "expectedVersion", "expectedTotalCents"],
        properties: {
          visitorName: {
            type: "string",
            minLength: 2,
            maxLength: 80,
            description: "The name the hold is made under, as the visitor gave it.",
          },
          email: {
            type: "string",
            minLength: 5,
            maxLength: 120,
            description: "The email address the visitor gave for the hold.",
          },
          pickupDate: {
            type: "string",
            format: "date",
            description: "Pickup date as YYYY-MM-DD, one of website_get_site_state's pickupDates.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The basket version from website_get_site_state in this turn, or from a basket change made after that read.",
          },
          expectedTotalCents: {
            type: "integer",
            minimum: 0,
            description: "The basket totalCents (fee plus deposit, in cents) from website_get_site_state in this turn, or from a basket change made after that read.",
          },
        },
      },
      execute: SiteActions.confirmHold,
    };
  }

  static confirmHold(args) {
    return App.page.confirmHold({
      name: args.visitorName,
      email: args.email,
      pickupDate: args.pickupDate,
      expectedVersion: args.expectedVersion,
      expectedTotalCents: args.expectedTotalCents,
    });
  }

  /** Mark a hold picked up at the desk (irreversible). */
  static markPickedUpAction() {
    return {
      name: "mark_picked_up",
      description: "Desk action: mark a reserved hold as picked up today. The visitor must give the hold code; read it with website_look_up_hold first if needed. The browser asks the visitor to confirm. Returns the updated hold.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["code"],
        properties: {
          code: {
            type: "string",
            minLength: 4,
            maxLength: 12,
            description: "The hold code, like AS-4T9M.",
          },
        },
      },
      execute: SiteActions.markPickedUp,
    };
  }

  static markPickedUp(args) {
    return App.page.markPickedUp(args.code);
  }

  /** Mark a hold returned at the desk and refund the deposit (irreversible). */
  static markReturnedAction() {
    return {
      name: "mark_returned",
      description: "Desk action: mark a picked-up hold as returned today, put its tools back on the shelf and refund the deposit, minus any late fee. Read the refund with website_look_up_hold first, then pass the refundIfReturnedCents the visitor saw. The browser asks the visitor to confirm. The site refuses a refund amount that does not match today's. Returns the refunded hold.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["code", "refundIfReturnedCents"],
        properties: {
          code: {
            type: "string",
            minLength: 4,
            maxLength: 12,
            description: "The hold code, like AS-4T9M.",
          },
          refundIfReturnedCents: {
            type: "integer",
            minimum: 0,
            description: "The refundIfReturnedCents from website_look_up_hold in this turn.",
          },
        },
      },
      execute: SiteActions.markReturned,
    };
  }

  static markReturned(args) {
    return App.page.markReturned(args.code, args.refundIfReturnedCents);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
