import { expect, test } from "@playwright/test";

test("plays a round from setup through scoring", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("BrainWave")).toBeVisible();

  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();

  await expect(page.getByText("Giv telefonen til den synske")).toBeVisible();
  await page.getByRole("button", { name: "Fortsæt" }).click();

  await page.locator(".card-choice").first().click();
  await expect(
    page.getByText("Se målet og giv et talt hint til dit team."),
  ).toBeVisible();
  await expect(page.locator(".band")).not.toHaveCount(0);
  await page.getByRole("button", { name: "Hintet er givet" }).click();

  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText("Giv telefonen til holdet")).toBeVisible();
  await expect(page.getByText("Sæt Markøren")).toBeVisible();
  await expect(page.locator(".band")).toHaveCount(0);
  await page.getByRole("button", { name: "Fortsæt" }).click();

  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Sæt Markøren")).toBeVisible();
  await expect(page.locator(".spectrum-tall .spectrum-tick")).toHaveCount(17);
  await expect(page.getByRole("button", { name: "Bekræft gæt" })).toBeDisabled();
  const spectrum = page.locator(".spectrum-tall");
  const box = await spectrum.boundingBox();
  if (!box) {
    throw new Error("Spectrum was not rendered");
  }
  await spectrum.click({ position: { x: box.width * 0.4, y: box.height / 2 } });
  await page.getByRole("button", { name: "Bekræft gæt" }).click();

  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText("Giv telefonen til det andet hold")).toBeVisible();
  await expect(page.getByText("Venstre eller højre fra gæt?")).toBeVisible();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Venstre" }).click();
  await page.getByRole("button", { name: "Bekræft retning" }).click();

  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText("Afslør målet")).toBeVisible();
  await expect(page.getByText("Venstre eller højre fra gæt?")).toBeVisible();
  await expect(page.locator(".band")).toHaveCount(0);
  await page.getByRole("button", { name: "Afslør" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Rundens point")).toBeVisible();
  await expect(page.locator(".band")).not.toHaveCount(0);
  await expect(page.getByText("Team Nord fik")).toBeVisible();
  await expect(page.getByText("Team Syd fik")).toBeVisible();

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Spillet er på pause")).toBeVisible();
  await expect(page.locator(".band")).toHaveCount(0);
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await expect(page.getByText("Rundens point")).toBeVisible();
});

test("restores the same round after refresh", async ({ page }) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.locator(".card-choice").first().click();
  await expect(
    page.getByText("Se målet og giv et talt hint til dit team."),
  ).toBeVisible();
  await page.waitForTimeout(250);

  await page.reload();
  await page.getByRole("button", { name: "Fortsæt spil" }).click();
  await expect(
    page.getByText("Se målet og giv et talt hint til dit team."),
  ).toBeVisible();
  await expect(page.locator(".band")).not.toHaveCount(0);
});

test("can quit after team A finishes a turn", async ({ page }) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Hold A");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Hold B");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.locator(".card-choice").first().click();
  await page.getByRole("button", { name: "Hintet er givet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();

  const spectrum = page.locator(".spectrum-tall");
  const box = await spectrum.boundingBox();
  if (!box) {
    throw new Error("Spectrum was not rendered");
  }
  await spectrum.click({ position: { x: box.width * 0.4, y: box.height / 2 } });
  await page.getByRole("button", { name: "Bekræft gæt" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.getByRole("button", { name: "Venstre" }).click();
  await page.getByRole("button", { name: "Bekræft retning" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Afslør" }).click();
  await page.getByRole("button", { name: "Næste runde" }).click();

  await expect(page.getByText("Giv telefonen til den synske")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Team Hold B" })).toBeVisible();
  await page.getByRole("button", { name: "Afslut spil" }).click();
  await page.getByRole("button", { name: "Ja, afslut" }).click();
  await expect(page.getByText("Holdnavne")).toBeVisible();
  await expect(page.getByText("Giv telefonen til den synske")).toHaveCount(0);
});

test("resets scores when a new game starts after quit", async ({ page }) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.locator(".card-choice").first().click();
  const target = await page.locator(".band").first().boundingBox();
  await page.getByRole("button", { name: "Hintet er givet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  const spectrum = page.locator(".spectrum-tall");
  const box = await spectrum.boundingBox();
  if (!box || !target) {
    throw new Error("Spectrum was not rendered");
  }
  const x = Math.max(
    4,
    Math.min(box.width - 4, target.x + target.width / 2 - box.x),
  );
  await spectrum.click({ position: { x, y: box.height / 2 } });
  await page.getByRole("button", { name: "Bekræft gæt" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.getByRole("button", { name: "Venstre" }).click();
  await page.getByRole("button", { name: "Bekræft retning" }).click();
  await page.getByRole("button", { name: "Afslør" }).click();

  const scored = await page.locator(".team-score-points").allTextContents();
  expect(scored).not.toEqual(["0", "1"]);

  await page.getByRole("button", { name: "Afslut spil" }).click();
  await page.getByRole("button", { name: "Ja, afslut" }).click();
  await expect(page.getByRole("heading", { name: "Holdnavne" })).toBeVisible();
  await expect(page.getByPlaceholder("Indtast Hold navn")).toHaveValue("");
  await expect(page.getByPlaceholder("Indtast Holdnavn")).toHaveValue("");

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await expect(page.locator(".team-score-points").nth(0)).toHaveText("0");
  await expect(page.locator(".team-score-points").nth(1)).toHaveText("1");
});

test("shows the start screen in the requested order", async ({ page }) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await expect(page.locator(".brainwave-mark")).toBeVisible();
  await expect(page.locator(".start-hero .spectrum")).toBeVisible();
  await expect(page.getByRole("heading", { name: "BrainWave" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Holdnavne" })).toBeVisible();
  await expect(page.getByText("Skriv navnene på de to hold.")).toHaveCount(0);
  await expect(page.getByText("Hold 1")).toBeVisible();
  await expect(page.getByPlaceholder("Indtast Hold navn")).toBeVisible();
  await expect(page.getByText("Hold 2")).toBeVisible();
  await expect(page.getByPlaceholder("Indtast Holdnavn")).toBeVisible();

  const panel = page.locator(".start-screen .panel");
  const start = page.getByRole("button", { name: "Start spillet" });
  const panelBox = await panel.boundingBox();
  const startBox = await start.boundingBox();
  if (!panelBox || !startBox) {
    throw new Error("Start screen layout was not rendered");
  }
  expect(Math.abs(panelBox.width - startBox.width)).toBeLessThan(2);
  expect(startBox.y).toBeGreaterThan(panelBox.y + panelBox.height - 1);
});

test("shows the psychic handover screen in the requested order", async ({
  page,
}) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page
    .getByPlaceholder("Indtast Hold navn")
    .fill("Et meget langt holdnavn der skal afkortes");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();

  await expect(page.locator(".brainwave-mark")).toBeVisible();
  await expect(page.getByRole("heading", { name: "BrainWave" })).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Team Et meget langt holdnavn der skal afkortes",
    }),
  ).toBeVisible();
  await expect(page.locator(".team-name")).toHaveText(
    "Team Et meget langt holdnavn der skal afkortes",
  );
  await expect(page.getByRole("heading", { name: "Team", exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("heading", { name: "Giv telefonen til den synske" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Fortsæt" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Afslut spil" })).toBeVisible();
  await expect(page.getByText("vælger en synsk")).toHaveCount(0);
  await expect(page.locator(".team-scores")).toBeVisible();
  await expect(page.locator(".team-score-center")).toHaveText("TeamPoint");
  await expect(page.locator(".start-screen .panel")).toHaveCount(2);

  const brand = page.locator(".start-title");
  const scores = page.locator(".team-scores");
  const teamBox = page.getByRole("heading", {
    name: "Team Et meget langt holdnavn der skal afkortes",
  });
  const handoverBox = page.getByRole("heading", {
    name: "Giv telefonen til den synske",
  });
  const continueButton = page.getByRole("button", { name: "Fortsæt" });
  const pauseButton = page.getByRole("button", { name: "Pause" });
  const brandBox = await brand.boundingBox();
  const scoresBox = await scores.boundingBox();
  const teamHeadingBox = await teamBox.boundingBox();
  const handoverBoxRect = await handoverBox.boundingBox();
  const continueBox = await continueButton.boundingBox();
  const pauseBox = await pauseButton.boundingBox();
  if (
    !brandBox ||
    !scoresBox ||
    !teamHeadingBox ||
    !handoverBoxRect ||
    !continueBox ||
    !pauseBox
  ) {
    throw new Error("Psychic handover layout was not rendered");
  }
  expect(scoresBox.y).toBeGreaterThan(brandBox.y);
  expect(teamHeadingBox.y).toBeGreaterThan(scoresBox.y);
  expect(handoverBoxRect.y).toBeGreaterThan(teamHeadingBox.y);
  expect(continueBox.y).toBeGreaterThan(handoverBoxRect.y);
  expect(pauseBox.y).toBeGreaterThan(continueBox.y);

  const overflow = await page.locator(".team-name").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      overflow: style.overflow,
      textOverflow: style.textOverflow,
      whiteSpace: style.whiteSpace,
      truncated: element.scrollWidth > element.clientWidth,
    };
  });
  expect(overflow).toEqual({
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    truncated: true,
  });
});

test("shows the choose card screen in the requested order", async ({ page }) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();

  await expect(page.locator(".brainwave-mark")).toBeVisible();
  await expect(page.getByRole("heading", { name: "BrainWave" })).toBeVisible();
  await expect(page.locator(".team-score-name").nth(0)).toHaveText("Nord");
  await expect(page.locator(".team-score-name").nth(1)).toHaveText("Syd");
  await expect(page.locator(".team-score-center")).toHaveText("TeamPoint");
  await expect(page.locator(".team-score-points").nth(0)).toHaveText("0");
  await expect(page.locator(".team-score-points").nth(1)).toHaveText("1");
  await expect(page.getByRole("heading", { name: "Vælg kort" })).toBeVisible();
  await expect(page.getByText("Side A")).toHaveCount(0);
  await expect(page.getByText("Side B")).toHaveCount(0);
  await expect(page.locator(".card-choice")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Afslut spil" })).toBeVisible();
  await expect(page.getByText("Den synske vælger den side")).toHaveCount(0);

  const activeColor = await page
    .locator(".team-score-name.active")
    .evaluate((element) => getComputedStyle(element).color);
  const startButtonColor = await page.evaluate(() => {
    const probe = document.createElement("button");
    probe.textContent = "Start spillet";
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  expect(activeColor).toBe(startButtonColor);
  await expect(page.locator(".team-score-name.active")).toHaveText("Nord");

  const brand = await page.locator(".start-title").boundingBox();
  const scores = await page.locator(".team-scores").boundingBox();
  const title = await page.getByRole("heading", { name: "Vælg kort" }).boundingBox();
  const card = await page.locator(".card-choice").first().boundingBox();
  const pause = await page.getByRole("button", { name: "Pause" }).boundingBox();
  if (!brand || !scores || !title || !card || !pause) {
    throw new Error("Choose card layout was not rendered");
  }
  expect(scores.y).toBeGreaterThan(brand.y);
  expect(title.y).toBeGreaterThan(scores.y);
  expect(card.y).toBeGreaterThan(title.y);
  expect(pause.y).toBeGreaterThan(card.y);
});

test("shows the give hint screen in the requested order", async ({ page }) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  const cardText = await page.locator(".card-choice").first().innerText();
  const [leftLabel, rightLabel] = cardText.split(" ↔ ");
  await page.locator(".card-choice").first().click();

  await expect(page.locator(".brainwave-mark")).toBeVisible();
  await expect(page.getByRole("heading", { name: "BrainWave" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vælg et Hint" })).toBeVisible();
  await expect(page.locator(".team-score-center")).toHaveText("TeamPoint");
  await expect(page.locator(".card-ends span").nth(0)).toHaveText(leftLabel);
  await expect(page.locator(".card-ends span").nth(1)).toHaveText(rightLabel);
  await expect(page.locator(".spectrum-tall")).toBeVisible();
  await expect(page.locator(".target-frame")).not.toHaveCount(0);
  await expect(
    page.getByText("Se målet og giv et talt hint til dit team."),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Inden telefonen gives videre, skal du trykke på knappen herunder.",
    ),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Hintet er givet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Afslut spil" })).toBeVisible();
  await expect(page.locator(".team-scores")).toBeVisible();
  await expect(page.locator(".start-screen .panel")).toHaveCount(2);
  await expect(page.locator(".start-screen .panel .card-ends")).toBeVisible();
  await expect(page.locator(".start-screen .panel .spectrum-tall")).toBeVisible();

  const cardFont = await page
    .locator(".card-ends")
    .evaluate((element) => getComputedStyle(element).fontSize);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  expect(cardFont).toBeTruthy();
});

test("shows the set marker screen in the requested order", async ({ page }) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.locator(".card-choice").first().click();
  await page.getByRole("button", { name: "Hintet er givet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();

  await expect(page.locator(".brainwave-mark")).toBeVisible();
  await expect(page.getByRole("heading", { name: "BrainWave" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sæt Markøren" })).toBeVisible();
  await expect(page.locator(".team-scores")).toBeVisible();
  await expect(page.locator(".team-score-center")).toHaveText("TeamPoint");
  await expect(page.getByText("Flyt markøren")).toHaveCount(0);
  await expect(page.locator(".card-ends")).toBeVisible();
  await expect(page.locator(".spectrum-tall")).toBeVisible();
  await expect(page.locator(".band")).toHaveCount(0);
  await expect(
    page.getByText("Marker på spektret hvor markøren skal sættes."),
  ).toBeVisible();
  await expect(
    page.getByText("Markeringen kan ændres, indtil det bekræftes."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Bekræft gæt" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Afslut spil" })).toBeVisible();
});

test("shows the left or right screen in the requested order", async ({
  page,
}) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.locator(".card-choice").first().click();
  await page.getByRole("button", { name: "Hintet er givet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  const spectrum = page.locator(".spectrum-tall");
  const box = await spectrum.boundingBox();
  if (!box) {
    throw new Error("Spectrum was not rendered");
  }
  await spectrum.click({ position: { x: box.width * 0.4, y: box.height / 2 } });
  await page.getByRole("button", { name: "Bekræft gæt" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();

  await expect(page.locator(".brainwave-mark")).toBeVisible();
  await expect(page.getByRole("heading", { name: "BrainWave" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Venstre eller højre fra gæt?" }),
  ).toBeVisible();
  await expect(page.locator(".team-scores")).toBeVisible();
  await expect(page.locator(".team-score-center")).toHaveText("TeamPoint");
  await expect(page.locator(".card-ends")).toBeVisible();
  await expect(page.locator(".spectrum-tall")).toBeVisible();
  await expect(page.locator(".marker")).toBeVisible();
  await expect(page.getByRole("button", { name: "Venstre" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Højre" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bekræft retning" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Afslut spil" })).toBeVisible();

  const borders = await page.evaluate(() => {
    const scale = document.querySelector(".spectrum-tall");
    const left = [...document.querySelectorAll("button")].find(
      (el) => el.textContent === "Venstre",
    );
    return {
      scale: getComputedStyle(scale).borderTopWidth,
      button: getComputedStyle(left).borderTopWidth,
      buttonColor: getComputedStyle(left).borderTopColor,
    };
  });
  expect(borders.button).toBe(borders.scale);
  expect(borders.buttonColor).toBe("rgb(255, 255, 255)");
});

test("shows the reveal step as a modal", async ({ page }) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.locator(".card-choice").first().click();
  await page.getByRole("button", { name: "Hintet er givet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  const spectrum = page.locator(".spectrum-tall");
  const box = await spectrum.boundingBox();
  if (!box) {
    throw new Error("Spectrum was not rendered");
  }
  await spectrum.click({ position: { x: box.width * 0.4, y: box.height / 2 } });
  await page.getByRole("button", { name: "Bekræft gæt" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.getByRole("button", { name: "Venstre" }).click();
  await page.getByRole("button", { name: "Bekræft retning" }).click();

  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Afslør målet" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Afslør" })).toBeVisible();
  await expect(page.getByText("Alle gæt er låst")).toHaveCount(0);
  await expect(page.getByText("Venstre eller højre fra gæt?")).toBeVisible();
  await expect(page.locator(".band")).toHaveCount(0);

  await page.getByRole("button", { name: "Afslør" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Rundens point")).toBeVisible();
  await expect(page.locator(".band")).not.toHaveCount(0);
});

test("shows the round points screen in the requested order", async ({
  page,
}) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }

  await page.getByPlaceholder("Indtast Hold navn").fill("Nord");
  await page.getByPlaceholder("Indtast Holdnavn").fill("Syd");
  await page.getByRole("button", { name: "Start spillet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  await page.locator(".card-choice").first().click();
  await page.getByRole("button", { name: "Hintet er givet" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();
  const spectrum = page.locator(".spectrum-tall");
  const box = await spectrum.boundingBox();
  if (!box) {
    throw new Error("Spectrum was not rendered");
  }
  await spectrum.click({ position: { x: box.width * 0.4, y: box.height / 2 } });
  await page.getByRole("button", { name: "Bekræft gæt" }).click();
  await page.getByRole("button", { name: "Fortsæt" }).click();

  const previous = await page.evaluate(() => {
    const title = document.querySelector(".start-screen .panel h2");
    const ends = document.querySelector(".card-ends");
    const scale = document.querySelector(".spectrum-tall");
    return {
      titleSize: getComputedStyle(title).fontSize,
      endsSize: getComputedStyle(ends).fontSize,
      scaleHeight: scale.getBoundingClientRect().height,
      scaleBorder: getComputedStyle(scale).borderTopWidth,
    };
  });

  await page.getByRole("button", { name: "Venstre" }).click();
  await page.getByRole("button", { name: "Bekræft retning" }).click();
  await page.getByRole("button", { name: "Afslør" }).click();

  await expect(page.locator(".brainwave-mark")).toBeVisible();
  await expect(page.getByRole("heading", { name: "BrainWave" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rundens point" })).toBeVisible();
  await expect(page.locator(".team-scores")).toBeVisible();
  await expect(page.locator(".team-score-center")).toHaveText("TeamPoint");
  await expect(page.locator(".card-ends")).toBeVisible();
  await expect(page.locator(".spectrum-tall")).toBeVisible();
  await expect(page.locator(".marker")).toBeVisible();
  await expect(page.locator(".band")).not.toHaveCount(0);
  await expect(page.getByText(/^Team Nord fik \d+ point$/)).toBeVisible();
  await expect(page.getByText(/^Team Syd fik \d+ point$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Næste runde" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Afslut spil" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bekræft retning" })).toHaveCount(0);

  const layout = await page.evaluate(() => {
    const title = document.querySelector(".start-screen .panel h2");
    const ends = document.querySelector(".card-ends");
    const scale = document.querySelector(".spectrum-tall");
    const score = document.querySelector(".round-score");
    const next = [...document.querySelectorAll("button")].find(
      (el) => el.textContent === "Næste runde",
    );
    return {
      titleSize: getComputedStyle(title).fontSize,
      endsSize: getComputedStyle(ends).fontSize,
      scoreSize: getComputedStyle(score).fontSize,
      scaleHeight: scale.getBoundingClientRect().height,
      scaleBorder: getComputedStyle(scale).borderTopWidth,
      buttonBorder: getComputedStyle(next).borderTopWidth,
      buttonColor: getComputedStyle(next).borderTopColor,
    };
  });
  expect(layout.titleSize).toBe(previous.titleSize);
  expect(layout.endsSize).toBe(previous.endsSize);
  expect(layout.scoreSize).toBe(previous.endsSize);
  expect(layout.scaleHeight).toBe(previous.scaleHeight);
  expect(layout.buttonBorder).toBe(layout.scaleBorder);
  expect(layout.buttonColor).toBe("rgb(255, 255, 255)");

  const brand = await page.locator(".start-title").boundingBox();
  const scores = await page.locator(".team-scores").boundingBox();
  const title = await page.getByRole("heading", { name: "Rundens point" }).boundingBox();
  const scale = await page.locator(".spectrum-tall").boundingBox();
  const activeScore = await page.getByText(/^Team Nord fik \d+ point$/).boundingBox();
  const opponentScore = await page.getByText(/^Team Syd fik \d+ point$/).boundingBox();
  const next = await page.getByRole("button", { name: "Næste runde" }).boundingBox();
  const pause = await page.getByRole("button", { name: "Pause" }).boundingBox();
  if (!brand || !scores || !title || !scale || !activeScore || !opponentScore || !next || !pause) {
    throw new Error("Round points layout was not rendered");
  }
  expect(scores.y).toBeGreaterThan(brand.y);
  expect(title.y).toBeGreaterThan(scores.y);
  expect(scale.y).toBeGreaterThan(title.y);
  expect(activeScore.y).toBeGreaterThan(scale.y);
  expect(opponentScore.y).toBeGreaterThan(activeScore.y);
  expect(next.y).toBeGreaterThan(opponentScore.y);
  expect(pause.y).toBeGreaterThan(next.y);
});

test("rejects empty team names", async ({ page }) => {
  await page.goto("/");
  const discard = page.getByRole("button", { name: "Slet gemt spil" });
  if (await discard.isVisible().catch(() => false)) {
    await discard.click();
  }
  await page.getByRole("button", { name: "Start spillet" }).click();
  await expect(page.getByText("Begge hold skal have et navn.")).toBeVisible();
});
