export interface Phone {
  code: string
  number: string
}

export interface Address {
  line1?: string
  line2?: string
  city?: string
  country?: string
}

export interface Project {
  id: string
  code: string
  name: string
  personInCharge?: string
  currency: "USD" | "KHR"
  contractAmount: number
  startDate?: string
  endDate?: string
  tel?: Phone
  fax?: Phone
  address?: Address
  status: "Active" | "Inactive"
  remarks?: string
  memo?: string
  location?: string
  description?: string
  createdDate?: string
}

const p = (code: string, number: string): Phone => ({ code, number })

const projectsSeed: Project[] = [
  { id: "p1",  code: "0000013466344", name: "Cambodia_2",                       personInCharge: "PIC",         currency: "USD", contractAmount: 100000,   tel: p("+855", "85979428"), fax: p("+855", "85979428"), address: { line1: "No. 12, Street 271", line2: "Sangkat Tuol Tumpung", city: "Phnom Penh", country: "Cambodia" }, status: "Inactive", remarks: "" },
  { id: "p2",  code: "008889000078",  name: "Car Repair Service",               personInCharge: "Hab",         currency: "USD", contractAmount: 1200,     startDate: "13-01-2023", endDate: "13-01-2023", address: { line1: "No. 45, Street 360", line2: "Sangkat Boeung Keng Kang", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p3",  code: "00001",          name: "Collaborate on social media with influencers", personInCharge: "Chea Sreynea", currency: "USD", contractAmount: 1500, startDate: "05-04-2022", endDate: "10-04-2022", tel: p("+855", "93333929"), address: { line1: "No. 8, Street 51", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p4",  code: "0088890006",     name: "Condo",                            personInCharge: "Yoko",        currency: "USD", contractAmount: 0,        startDate: "03-12-2025", endDate: "03-12-2025", address: { line1: "No. 102, Street 105", city: "Phnom Penh", country: "Cambodia" }, status: "Inactive" },
  { id: "p5",  code: "0088890003",     name: "Cow boy",                          personInCharge: "korean",      currency: "USD", contractAmount: 10000,    startDate: "13-01-2023", endDate: "13-01-2023", address: { line1: "No. 23, Street 130", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p6",  code: "KHO-009767",     name: "Customer Support Device Site",     currency: "USD", contractAmount: 1000,     startDate: "18-07-2022", endDate: "18-07-2022", address: { line1: "No. 56, Street 214", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p7",  code: "0000031735",     name: "Employee Workshop",                personInCharge: "MonikaSoush", currency: "USD", contractAmount: 1050,     startDate: "07-12-2022", endDate: "07-12-2022", address: { line1: "No. 9, Sihanoukville Beach Road", city: "Sihanoukville", country: "Cambodia" }, status: "Active" },
  { id: "p8",  code: "0000031731",     name: "Holiday eating seafood",           currency: "USD", contractAmount: 0,        startDate: "01-07-2022", endDate: "01-07-2022", address: { line1: "No. 77, Street 240", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p9",  code: "k00056789",      name: "Invest new company",               personInCharge: "Nika",        currency: "USD", contractAmount: 2000,     startDate: "24-03-2022", endDate: "24-03-2022", address: { line1: "No. 14, Street 63", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p10", code: "00031722",       name: "KB Support",                       personInCharge: "sothy",       currency: "KHR", contractAmount: 5000,     startDate: "17-03-2022", endDate: "01-03-2023", tel: p("+855", "95537348"), address: { line1: "No. 100, Street 598", line2: "Sangkat Chrang Chamres", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p11", code: "0000031726",     name: "kosign",                           currency: "USD", contractAmount: 0,        startDate: "28-03-2022", endDate: "28-03-2022", address: { line1: "No. 33, Mao Tse Toung Blvd", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p12", code: "0088890005",     name: "kosign store",                     personInCharge: "HAP",         currency: "USD", contractAmount: 100000,   startDate: "27-01-2025", endDate: "27-01-2025", address: { line1: "No. 5, Street 178", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p13", code: "12313213213213", name: "Leo",                              personInCharge: "ROnaldo",     currency: "USD", contractAmount: 1000,     startDate: "28-02-2024", endDate: "28-02-2024", tel: p("+855", "93333929"), address: { line1: "National Road 5", city: "Battambang", country: "Cambodia" }, status: "Active" },
  { id: "p14", code: "0088890010",     name: "Mango Orchard",                    personInCharge: "Sok",         currency: "USD", contractAmount: 3500,     startDate: "10-05-2023", endDate: "10-05-2024", address: { line1: "No. 445, Monivong Blvd", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p15", code: "0088890011",     name: "Phnom Penh Tower",                 personInCharge: "Vanna",       currency: "USD", contractAmount: 250000,   startDate: "01-01-2024", endDate: "31-12-2026", address: { line1: "No. 88, Street 271", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p16", code: "0088890012",     name: "Retail Expansion",                 personInCharge: "Dara",        currency: "USD", contractAmount: 75000,    startDate: "15-06-2023", endDate: "15-06-2024", address: { line1: "No. 19, Street 315", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p17", code: "0088890013",     name: "Mobile App Launch",                personInCharge: "Sreypov",     currency: "USD", contractAmount: 18000,    startDate: "01-09-2023", endDate: "30-11-2023", address: { line1: "National Road 4", city: "Kandal", country: "Cambodia" }, status: "Active" },
  { id: "p18", code: "0088890014",     name: "Warehouse Renovation",             personInCharge: "Panha",       currency: "USD", contractAmount: 42000,    startDate: "05-02-2024", endDate: "05-06-2024", address: { line1: "No. 60, Street 245", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p19", code: "0088890015",     name: "Office Relocation",                personInCharge: "Sopheak",     currency: "USD", contractAmount: 15000,    startDate: "20-11-2023", endDate: "20-12-2023", address: { line1: "No. 25, Street 163", city: "Phnom Penh", country: "Cambodia" }, status: "Inactive" },
  { id: "p20", code: "0088890016",     name: "Training Program",                 personInCharge: "Kanha",       currency: "USD", contractAmount: 8000,     startDate: "01-03-2024", endDate: "01-06-2024", address: { line1: "No. 7, Street 282", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p21", code: "0088890017",     name: "Digital Marketing Campaign",       personInCharge: "Bora",        currency: "USD", contractAmount: 12000,    startDate: "15-04-2024", endDate: "15-07-2024", address: { line1: "No. 211, Norodom Blvd", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p22", code: "0088890018",     name: "Annual Audit",                     personInCharge: "Rithy",       currency: "USD", contractAmount: 6000,     startDate: "01-01-2025", endDate: "31-03-2025", address: { line1: "No. 41, Street 109", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p23", code: "0088890019",     name: "Customer Loyalty Program",         personInCharge: "Sokha",       currency: "USD", contractAmount: 9000,     startDate: "01-07-2024", endDate: "30-06-2025", address: { line1: "No. 16, Street 95", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p24", code: "0088890020",     name: "Vendor Management System",         personInCharge: "Vuthy",       currency: "USD", contractAmount: 22000,    startDate: "10-08-2024", endDate: "10-02-2025", address: { line1: "National Road 6", city: "Siem Reap", country: "Cambodia" }, status: "Inactive" },
  { id: "p25", code: "0088890021",     name: "Green Energy Initiative",          personInCharge: "Lina",        currency: "USD", contractAmount: 55000,    startDate: "01-10-2024", endDate: "31-12-2025", address: { line1: "No. 73, Street 199", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p26", code: "0088890022",     name: "Product Line Refresh",             personInCharge: "Ponlok",      currency: "USD", contractAmount: 31000,    startDate: "05-05-2024", endDate: "05-11-2024", address: { line1: "No. 30, Street 484", city: "Phnom Penh", country: "Cambodia" }, status: "Active" },
  { id: "p27", code: "0088890023",     name: "Sales Territory Expansion",        personInCharge: "Theary",      currency: "USD", contractAmount: 17106.99, startDate: "20-02-2025", endDate: "20-08-2025", address: { line1: "No. 64, Street 432", city: "Phnom Penh", country: "Cambodia" }, status: "Inactive" },
]

import { createPersistedArray } from "@/lib/api/persisted-store"

const projectsPersist = createPersistedArray<Project>("wabooks-projects", projectsSeed, 2)

export const mockProjects: Project[] = projectsPersist.data
export const saveProjects = projectsPersist.save
