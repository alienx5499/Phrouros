import { describe, expect, it } from "vitest";
import {
  evaluateImc25Rows,
  filterAndMapImc25,
  type Imc25Row,
  isIndiaLinkedRow,
  mapImc25ScamType,
  parseImc25Csv,
  sampleRowsDeterministically,
  splitImc25Rows,
} from "./imc25";

function makeRow(overrides: Partial<Imc25Row> = {}): Imc25Row {
  return {
    time: "2023-05-01",
    sender_id: "phone number",
    telephone_number_type: "MOBILE",
    original_network_name: "",
    original_network_country: "",
    text: "",
    translation: "",
    language: "English",
    url_shortener: "",
    named_entity: "",
    scam_type: "banking",
    lure_principles: "",
    ...overrides,
  };
}

describe("parseImc25Csv", () => {
  it("parses quoted fields, embedded commas, escaped quotes, and newlines", () => {
    const csv = [
      "time,sender_id,telephone_number_type,original_network_name,original_network_country,text,translation,language,url_shortener,named_entity,scam_type,lure_principles",
      '2023-05-01,phone number,MOBILE,AirTel,IND,"Dear SBI user,\nYour ""KYC"" is pending, click <URL>",,English,,State Bank of India,banking,"authority,time/urgency"',
      "2023-05-02,sender,BAD_FORMAT,,,Delivery failed,,English,,,delivery,time/urgency",
    ].join("\n");

    const rows = parseImc25Csv(csv);
    expect(rows).toHaveLength(2);
    const [first, second] = rows;
    expect(first?.original_network_country).toBe("IND");
    expect(first?.text).toBe(
      'Dear SBI user,\nYour "KYC" is pending, click <URL>',
    );
    expect(first?.named_entity).toBe("State Bank of India");
    expect(first?.lure_principles).toBe("authority,time/urgency");
    expect(second?.scam_type).toBe("delivery");
  });
});

describe("isIndiaLinkedRow", () => {
  it("selects rows with original_network_country IND", () => {
    expect(
      isIndiaLinkedRow(
        makeRow({
          original_network_country: "IND",
          text: "Generic message",
        }),
      ),
    ).toBe(true);
  });

  it("excludes rows explicitly from non-IND network countries even if Vodafone is the carrier", () => {
    expect(
      isIndiaLinkedRow(
        makeRow({
          original_network_country: "ESP",
          original_network_name: "Vodafone",
          text: "Su paquete sigue retenido en aduanas",
        }),
      ),
    ).toBe(false);
    expect(
      isIndiaLinkedRow(
        makeRow({
          original_network_country: "PAK",
          language: "Urdu",
          text: "Rs.5000 prize won",
        }),
      ),
    ).toBe(false);
  });

  it("selects empty-country rows mentioning Indian banks, UPI apps, Indian brands, +91, INR, or Indian govt entities", () => {
    expect(
      isIndiaLinkedRow(
        makeRow({
          text: "Dear HDFC user your NetBanking is blocked. Update PAN card.",
        }),
      ),
    ).toBe(true);
    expect(
      isIndiaLinkedRow(
        makeRow({
          text: "Receive Rs. 2500 cashback on PhonePe now",
        }),
      ),
    ).toBe(true);
    expect(
      isIndiaLinkedRow(
        makeRow({
          text: "Call +91 9876543210 for India Post parcel customs",
        }),
      ),
    ).toBe(true);
    expect(
      isIndiaLinkedRow(
        makeRow({
          text: "Your Aadhaar e-KYC is pending with UIDAI",
        }),
      ),
    ).toBe(true);
    expect(
      isIndiaLinkedRow(
        makeRow({
          text: "INR 4999 debited from your Paytm wallet",
        }),
      ),
    ).toBe(true);
  });

  it("rejects non-India empty-country rows", () => {
    expect(
      isIndiaLinkedRow(
        makeRow({
          text: "USPS: Your package has arrived at the warehouse. Click here.",
          named_entity: "USPS",
        }),
      ),
    ).toBe(false);
    expect(
      isIndiaLinkedRow(
        makeRow({
          language: "Urdu",
          text: "Rs. 1000 transferred to your account",
        }),
      ),
    ).toBe(false);
  });
});

describe("mapImc25ScamType", () => {
  it("maps banking/KYC to kyc_bank_block and delivery to courier_parcel", () => {
    expect(mapImc25ScamType("banking")).toBe("kyc_bank_block");
    expect(mapImc25ScamType("Banking")).toBe("kyc_bank_block");
    expect(mapImc25ScamType("delivery")).toBe("courier_parcel");
  });

  it("maps unmapped dataset categories honestly to other without inventing labels", () => {
    expect(mapImc25ScamType("government")).toBe("other");
    expect(mapImc25ScamType("telecom")).toBe("other");
    expect(mapImc25ScamType("spam")).toBe("other");
    expect(mapImc25ScamType("others")).toBe("other");
    expect(mapImc25ScamType("wrong number")).toBe("other");
    expect(mapImc25ScamType("hey mum/dad")).toBe("other");
    expect(mapImc25ScamType("")).toBe("other");
  });
});

describe("filterAndMapImc25 & sampleRowsDeterministically", () => {
  it("filters India rows and preserves deterministic sampling with fixed seed", () => {
    const rows: Imc25Row[] = [
      makeRow({
        original_network_country: "IND",
        text: "SBI KYC block",
        scam_type: "banking",
      }),
      makeRow({
        original_network_country: "USA",
        text: "IRS tax",
        scam_type: "government",
      }),
      makeRow({ text: "India Post parcel held", scam_type: "delivery" }),
      makeRow({
        original_network_country: "IND",
        text: "TRAI sim block",
        scam_type: "telecom",
      }),
    ];
    const filtered = filterAndMapImc25(rows);
    expect(filtered).toHaveLength(3);
    expect(filtered.map((r) => r.mappedType)).toEqual([
      "kyc_bank_block",
      "courier_parcel",
      "other",
    ]);

    const s1 = sampleRowsDeterministically(filtered, 2, 42);
    const s2 = sampleRowsDeterministically(filtered, 2, 42);
    expect(s1).toEqual(s2);
    expect(s1).toHaveLength(2);

    const split1 = splitImc25Rows(filtered, 42);
    const split2 = splitImc25Rows(filtered, 42);
    expect(split1).toEqual(split2);
    expect(split1.dev.length + split1.test.length).toBe(filtered.length);
  });
});

describe("evaluateImc25Rows", () => {
  it("runs rules-only checker (no model calls) and computes recall, mapped match rate, and safe count", async () => {
    const items = filterAndMapImc25([
      makeRow({
        original_network_country: "IND",
        scam_type: "banking",
        text: "Dear SBI user, your account will be blocked today. Update your PAN KYC at http://bit.ly/sbi-kyc",
      }),
      makeRow({
        original_network_country: "IND",
        scam_type: "delivery",
        text: "Your India Post parcel is held at customs. Pay Rs 50 fee at http://bit.ly/post-pay",
      }),
      makeRow({
        original_network_country: "IND",
        scam_type: "others",
        text: "Hello friend how are you doing today",
      }),
    ]);

    const report = await evaluateImc25Rows(items);
    expect(report.totalIndiaRows).toBe(3);
    expect(report.countsByMappedType).toEqual({
      kyc_bank_block: 1,
      courier_parcel: 1,
      other: 1,
    });
    expect(report.flaggedAsScam + report.markedSafe).toBe(3);
    expect(report.mappedRowsTotal).toBe(2);
    expect(report.recall).toBeCloseTo(report.flaggedAsScam / 3, 4);
  });
});
