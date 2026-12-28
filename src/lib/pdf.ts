type HostWindow = Window & { claude?: { use?: (name: "downloads") => Promise<{ save(file: { filename: string; data: Blob }): Promise<unknown> } | null> } };

/**
 * Тайланг PDF болгоно. Кирилл, ₮ тэмдэгт зөв гарахын тулд хэсэг бүрийг зураг болгож A4 дээр байрлуулна.
 * `data-pdf-block` шинжтэй хэсэг бүр хуудас дундуур тасрахгүй.
 */
export async function downloadPdf(root: HTMLElement, filename: string) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  await document.fonts.ready;

  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const margin = 10, width = 190, bottom = 287;
  let y = margin;

  for (const block of Array.from(root.querySelectorAll<HTMLElement>("[data-pdf-block]"))) {
    /** Хэсгийг хуваах боломжтой цэгүүд (мөрийн төгсгөл), блокийн өндөрт харьцуулсан 0–1 */
    let breaks: number[] = [];
    const canvas = await html2canvas(block, {
      scale: 2,
      backgroundColor: "#ffffff",
      windowWidth: 1000,
      onclone: (doc, el) => {
        const clonedRoot = doc.querySelector<HTMLElement>("[data-pdf-root]");
        if (clonedRoot) clonedRoot.style.width = "760px";
        doc.querySelectorAll<HTMLElement>("*").forEach((n) => { n.style.animation = "none"; n.style.transition = "none"; });
        const style = doc.createElement("style");
        // img: html2canvas-ийн текстийн шилжилтийг засна. line-through буруу байрлалд зурагддаг.
        style.textContent = "img{display:inline-block}.line-through{text-decoration:none}.num{font-variant-numeric:normal}";
        doc.head.appendChild(style);
        const box = el.getBoundingClientRect();
        breaks = Array.from(el.querySelectorAll("li, tr"))
          .map((row) => (row.getBoundingClientRect().bottom - box.top + 6) / box.height)
          .sort((a, b) => a - b);
      },
    });

    const pxPerMm = canvas.width / width;
    const total = canvas.height;
    const pageHeight = (bottom - margin) * pxPerMm;
    let start = 0;
    while (start < total) {
      const space = (bottom - y) * pxPerMm;
      let end = total;
      if (total - start > space) {
        // Багтах хамгийн доод мөрийн төгсгөлөөр таслана
        const fit = breaks.map((b) => b * total).filter((b) => b > start && b - start <= space).pop();
        const worthIt = fit !== undefined && fit - start > 40 * pxPerMm;
        if (worthIt) end = fit;
        else if (y > margin) { pdf.addPage(); y = margin; continue; }
        else end = start + pageHeight;
      }
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = Math.ceil(end - start);
      slice.getContext("2d")!.drawImage(canvas, 0, start, canvas.width, slice.height, 0, 0, canvas.width, slice.height);
      const height = slice.height / pxPerMm;
      pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", margin, y, width, height);
      y += height;
      start = end;
      if (start < total) { pdf.addPage(); y = margin; }
    }
    y += 4;
  }
  // claude.ai дээрх урьдчилсан харагдацад хөтчийн шууд татах боломжгүй тул host-ийн API ашиглана
  const host = (window as HostWindow).claude;
  if (host?.use) {
    const downloads = await host.use("downloads");
    if (!downloads) throw new Error("Энэ орчинд файл татах боломжгүй");
    await downloads.save({ filename, data: pdf.output("blob") });
  } else {
    pdf.save(filename);
  }
}
