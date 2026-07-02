export type EFilingType = "Sales" | "Purchases" | "Salary" | "WithHolding"
export interface EFilingRecord { id: string; type: EFilingType; period: string; rate?: number; lastDownload: string; downloadBy: string }

export const mockEFilingSales: EFilingRecord[] = [
  { id: "1", type: "Sales", period: "2022-03", lastDownload: "21-07-2023 10:40:37", downloadBy: "Chou Kimleng" },
  { id: "2", type: "Sales", period: "2022-05", lastDownload: "30-06-2022 15:10:41", downloadBy: "រាជ បារំ" },
  { id: "3", type: "Sales", period: "2022-10", lastDownload: "21-10-2022 14:24:07", downloadBy: "Chou Kimleng" },
  { id: "4", type: "Sales", period: "2022-01", lastDownload: "24-10-2022 09:57:07", downloadBy: "Chou Kimleng" },
  { id: "5", type: "Sales", period: "2022-04", lastDownload: "24-10-2022 10:04:04", downloadBy: "Chan Youvita" },
  { id: "6", type: "Sales", period: "2022-08", lastDownload: "24-10-2022 13:16:16", downloadBy: "Chou Kimleng" },
  { id: "7", type: "Sales", period: "2022-09", lastDownload: "31-10-2022 08:26:54", downloadBy: "Chan Youvita" },
  { id: "8", type: "Sales", period: "2022-11", lastDownload: "24-11-2022 16:29:20", downloadBy: "Tonle Basaak" },
  { id: "9", type: "Sales", period: "2022-12", lastDownload: "21-07-2023 10:34:16", downloadBy: "Tonle Basaak" },
]

export const mockEFilingPurchases: EFilingRecord[] = [
  { id: "1", type: "Purchases", period: "2022-04", lastDownload: "24-10-2022 09:57:14", downloadBy: "Chou Kimleng" },
  { id: "2", type: "Purchases", period: "2022-03", lastDownload: "14-11-2022 10:15:44", downloadBy: "Chan Youvita" },
  { id: "3", type: "Purchases", period: "2022-01", lastDownload: "21-10-2022 16:34:58", downloadBy: "Chan Youvita" },
  { id: "4", type: "Purchases", period: "2022-10", lastDownload: "26-10-2022 15:44:42", downloadBy: "Chou Kimleng" },
  { id: "5", type: "Purchases", period: "2022-11", lastDownload: "25-11-2022 15:48:34", downloadBy: "Chou Kimleng" },
]

export const mockEFilingSalary: EFilingRecord[] = [
  { id: "1", type: "Salary", period: "2022-03", rate: 4050, lastDownload: "24-10-2022 09:57:20", downloadBy: "Chou Kimleng" },
  { id: "2", type: "Salary", period: "2022-05", rate: 4061, lastDownload: "08-12-2022 14:55:21", downloadBy: "Chou Kimleng" },
  { id: "3", type: "Salary", period: "2022-04", rate: 4050, lastDownload: "24-10-2022 13:16:53", downloadBy: "Chou Kimleng" },
  { id: "4", type: "Salary", period: "2022-01", rate: 5138, lastDownload: "27-10-2022 13:05:04", downloadBy: "Chan Youvita" },
  { id: "5", type: "Salary", period: "2022-10", rate: 4138, lastDownload: "08-12-2022 14:55:48", downloadBy: "Chou Kimleng" },
  { id: "6", type: "Salary", period: "2022-02", rate: 5138, lastDownload: "27-10-2022 13:47:13", downloadBy: "Chan Youvita" },
]

export const mockEFilingWithholding: EFilingRecord[] = [
  { id: "1", type: "WithHolding", period: "2022-08", lastDownload: "24-10-2022 13:17:00", downloadBy: "Chou Kimleng" },
  { id: "2", type: "WithHolding", period: "2022-10", lastDownload: "31-10-2022 08:25:48", downloadBy: "Chan Youvita" },
  { id: "3", type: "WithHolding", period: "2022-03", lastDownload: "08-12-2022 14:22:33", downloadBy: "Chou Kimleng" },
]
