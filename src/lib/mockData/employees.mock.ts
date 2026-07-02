export interface Employee {
  id: string
  nameKh: { family: string; given: string }
  nameEn: { family: string; given: string }
  employeeNo: string
  legalIdType: string
  legalIdNumber: string
  gender: "Male" | "Female"
  dateOfBirth: string
  nationality: string
  position: string
  department: string
  officeNo: string
  mobileNo: string
  emergencyNo: string
  email: string
  entryDate: string
  leaveDate: string
  address: { line1: string; line2: string; city: string; country: string }
  status: "Active" | "Inactive"
  subscribed: boolean
  photo?: string
  bankAccount?: string
  bankName?: string
  password?: string
  passwordResetAt?: string
  eFiling?: {
    citizen?: string
    employeeType?: "Resident" | "Non-Resident"
    married?: "Yes" | "No"
    dependentChild?: number
    position?: string
  }
}

export const mockEmployees: Employee[] = [
  { id: "e1", nameKh: { family: "ចាន់", given: "យូវីតា" }, nameEn: { family: "Chan", given: "Youvita" }, employeeNo: "20220301_001", legalIdType: "National ID", legalIdNumber: "012345678", gender: "Male", dateOfBirth: "15-06-1990", nationality: "Cambodian", position: "Senior Software Engineer I", department: "Engineering", officeNo: "+855 23900530", mobileNo: "+855 81386945", emergencyNo: "", email: "paochinda79@gmail.com", entryDate: "01-03-2022", leaveDate: "", address: { line1: "#123, Street 271", line2: "Sangkat Toul Tompong", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: true },
  { id: "e2", nameKh: { family: "ជា", given: "រ៉តមុនីតា" }, nameEn: { family: "Chea", given: "Ratmonita" }, employeeNo: "20220301_002", legalIdType: "National ID", legalIdNumber: "012345679", gender: "Female", dateOfBirth: "22-08-1992", nationality: "Cambodian", position: "Senior QA Engineer I", department: "QA", officeNo: "+855 23900534", mobileNo: "+855 87322208", emergencyNo: "", email: "chea.monita22@gmail.com", entryDate: "01-03-2022", leaveDate: "", address: { line1: "#45, Street 360", line2: "", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: true },
  { id: "e3", nameKh: { family: "កុល", given: "បូរ៉ាន់" }, nameEn: { family: "Kol", given: "Boran" }, employeeNo: "20220315_003", legalIdType: "National ID", legalIdNumber: "012345680", gender: "Male", dateOfBirth: "10-01-1985", nationality: "Cambodian", position: "Manager I", department: "Management", officeNo: "", mobileNo: "+855 12888999", emergencyNo: "", email: "borankol.180@gmail.com", entryDate: "15-03-2022", leaveDate: "", address: { line1: "#78, Monivong Blvd", line2: "", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: true },
  { id: "e4", nameKh: { family: "ហេង", given: "ហាប់" }, nameEn: { family: "Heng", given: "Hab" }, employeeNo: "20220401_004", legalIdType: "National ID", legalIdNumber: "012345681", gender: "Male", dateOfBirth: "05-11-1988", nationality: "Cambodian", position: "Manager II", department: "Management", officeNo: "", mobileNo: "+855 12796533", emergencyNo: "", email: "henghab@kosign.com.kh", entryDate: "01-04-2022", leaveDate: "", address: { line1: "#200, Russian Blvd", line2: "", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: true },
  { id: "e5", nameKh: { family: "ជូ", given: "គីមឡេង" }, nameEn: { family: "Chou", given: "Kimleng" }, employeeNo: "20220501_005", legalIdType: "National ID", legalIdNumber: "012345682", gender: "Female", dateOfBirth: "18-03-1993", nationality: "Cambodian", position: "Accountant I", department: "Finance", officeNo: "", mobileNo: "+855 12345678", emergencyNo: "", email: "ratmonita.chea@gmail.com", entryDate: "01-05-2022", leaveDate: "", address: { line1: "#55, Street 108", line2: "", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: true },
  { id: "e6", nameKh: { family: "អៀ", given: "ពិសិដ្ឋ" }, nameEn: { family: "Ear", given: "Piseth" }, employeeNo: "20220601_006", legalIdType: "National ID", legalIdNumber: "012345683", gender: "Male", dateOfBirth: "25-07-1995", nationality: "Cambodian", position: "Developer I", department: "Engineering", officeNo: "", mobileNo: "+855 17912851", emergencyNo: "", email: "pisethear012@gmail.com", entryDate: "01-06-2022", leaveDate: "", address: { line1: "#12, Street 2004", line2: "", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: false },
  { id: "e7", nameKh: { family: "អូរី", given: "តូកាតា" }, nameEn: { family: "Ori", given: "Tokata" }, employeeNo: "20220701_007", legalIdType: "National ID", legalIdNumber: "012345684", gender: "Male", dateOfBirth: "30-12-1994", nationality: "Cambodian", position: "Developer II", department: "Engineering", officeNo: "", mobileNo: "+855 10785306", emergencyNo: "", email: "oritokata@gmail.com", entryDate: "01-07-2022", leaveDate: "", address: { line1: "#89, National Road 1", line2: "", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: false },
  { id: "e8", nameKh: { family: "សុំ", given: "តៃម៉ូ" }, nameEn: { family: "Sum", given: "Taimo" }, employeeNo: "20220801_008", legalIdType: "National ID", legalIdNumber: "012345685", gender: "Male", dateOfBirth: "14-09-1987", nationality: "Cambodian", position: "HR Manager", department: "HR", officeNo: "", mobileNo: "+855 12987654", emergencyNo: "", email: "sumtaimo@gmail.com", entryDate: "01-08-2022", leaveDate: "", address: { line1: "#33, Norodom Blvd", line2: "", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: true },
  { id: "e9", nameKh: { family: "សុខនី", given: "រ៉ន់" }, nameEn: { family: "Sokny", given: "Ran" }, employeeNo: "20220901_009", legalIdType: "National ID", legalIdNumber: "012345686", gender: "Male", dateOfBirth: "02-04-1991", nationality: "Cambodian", position: "Finance Officer", department: "Finance", officeNo: "", mobileNo: "+855 69334425", emergencyNo: "", email: "soknyran.dev@gmail.com", entryDate: "01-09-2022", leaveDate: "", address: { line1: "#500, Sisowath Quay", line2: "", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: true },
  { id: "e10", nameKh: { family: "ទន្លេ", given: "បាសាក់" }, nameEn: { family: "Tonle", given: "Basaak" }, employeeNo: "20220101_010", legalIdType: "National ID", legalIdNumber: "012345687", gender: "Male", dateOfBirth: "20-02-1980", nationality: "Cambodian", position: "Director", department: "Executive", officeNo: "", mobileNo: "+855 12111222", emergencyNo: "", email: "tonlebasaak@gmail.com", entryDate: "01-01-2022", leaveDate: "", address: { line1: "#168, Russian Blvd", line2: "Sangkat Teok Tla", city: "Phnom Penh", country: "Cambodia" }, status: "Active", subscribed: true },
  { id: "e11", nameKh: { family: "ខែម", given: "សុផល" }, nameEn: { family: "Khem", given: "Sophal" }, employeeNo: "20221001_011", legalIdType: "National ID", legalIdNumber: "012345688", gender: "Male", dateOfBirth: "08-07-1990", nationality: "Cambodian", position: "Sales Executive", department: "Sales", officeNo: "", mobileNo: "+855 96555888", emergencyNo: "", email: "khemsophal@gmail.com", entryDate: "01-10-2022", leaveDate: "31-03-2025", address: { line1: "#7, Street 271", line2: "", city: "Phnom Penh", country: "Cambodia" }, status: "Inactive", subscribed: false },
]
