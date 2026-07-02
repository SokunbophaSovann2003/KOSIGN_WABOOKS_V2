export type UserRole = "User" | "Administrator" | "Employee"

export interface SystemUser {
  id: string
  name: string
  idEmail: string
  mobileNo: string
  email: string
  role: UserRole
  lastLogin: string
  status: "Active" | "Inactive"
  avatar?: string
}

export const mockUsers: SystemUser[] = [
  { id: "u1",  name: "소티",              idEmail: "sothy@gmail.com",            mobileNo: "+855 92379947",  email: "sothyinsuhfgh@gmail.com",  role: "User",           lastLogin: "08-04-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=12" },
  { id: "u2",  name: "ហេង ហាប់",          idEmail: "kosign1314@gmail.com",       mobileNo: "+855 69383804",  email: "yanchhuongksign@gmail.com", role: "Administrator",  lastLogin: "08-04-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=33" },
  { id: "u3",  name: "2rothnak098@gmail.com", idEmail: "2rothnak098@gmail.com",  mobileNo: "+855 995474452", email: "2rothnak098@gmail.com",    role: "Administrator",  lastLogin: "08-04-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=51" },
  { id: "u4",  name: "Chamnab",           idEmail: "chamnabkol6666@gmail.com",   mobileNo: "+855 10932080",  email: "chamnabkol6666@gmail.com", role: "Administrator",  lastLogin: "07-04-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=8" },
  { id: "u5",  name: "Chan Youvita",      idEmail: "chanyouvita@gmail.com",      mobileNo: "+855 70922049",  email: "chanyouvita@gmail.com",    role: "Administrator",  lastLogin: "06-04-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=47" },
  { id: "u6",  name: "Chinda PAO",        idEmail: "paochinda05@gmail.com",      mobileNo: "+855 87632331",  email: "paochinda05@gmail.com",    role: "Administrator",  lastLogin: "08-04-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=26" },
  { id: "u7",  name: "Chou Kimleng",      idEmail: "ratmonita.chea@gmail.com",   mobileNo: "+855 87322208",  email: "chea.monita22@gmail.com",  role: "Administrator",  lastLogin: "05-04-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=23" },
  { id: "u8",  name: "Dev",               idEmail: "dev@gmail.com",              mobileNo: "+855 77590016",  email: "dev@gmail.com",            role: "Administrator",  lastLogin: "04-04-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=14" },
  { id: "u9",  name: "Heng Hab",          idEmail: "henghab@kosign.com.kh",      mobileNo: "+855 69383804",  email: "heng2222hab@gmail.com",    role: "Administrator",  lastLogin: "03-04-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=53" },
  { id: "u10", name: "Heng Hap",          idEmail: "heng2222hap@gmail.com",      mobileNo: "+855 12829828",  email: "heng2222hab@gmail.com",    role: "User",           lastLogin: "01-04-2026", status: "Active" },
  { id: "u11", name: "Kiminato...",       idEmail: "tokata90@gmail.com",         mobileNo: "+855 10785306",  email: "tokata90@gmail.com",       role: "Administrator",  lastLogin: "30-03-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=60" },
  { id: "u12", name: "Kol Boran",         idEmail: "borankol.180@gmail.com",     mobileNo: "+855 10620232",  email: "kolboran5@gmail.com",      role: "Employee",       lastLogin: "29-03-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=15" },
  { id: "u13", name: "Ly Vireakdara",     idEmail: "vireakdara@gmail.com",       mobileNo: "+855 89599327",  email: "lyvireakdara@gmail.com",   role: "Employee",       lastLogin: "28-03-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=59" },
  { id: "u14", name: "Mr. Tokata",        idEmail: "w.tokata@gmail.com",         mobileNo: "+855 10785306",  email: "w.tokata@gmail.com",       role: "User",           lastLogin: "27-03-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=68" },
  { id: "u15", name: "Nori",              idEmail: "nururiyat@gmail.com",        mobileNo: "+855 12345999",  email: "nururiyat@gmail.com",      role: "User",           lastLogin: "26-03-2026", status: "Active" },
  { id: "u16", name: "Sokny Ran",         idEmail: "soknyran.dev@gmail.com",     mobileNo: "+855 12666777",  email: "soknyran.dev@gmail.com",   role: "Employee",       lastLogin: "25-03-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=5" },
  { id: "u17", name: "Sum Taimo",         idEmail: "sumtaimo@gmail.com",         mobileNo: "+855 12987654",  email: "sumtaimo@gmail.com",       role: "User",           lastLogin: "24-03-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=64" },
  { id: "u18", name: "Tonle Basaak",      idEmail: "tonlebasaak@gmail.com",      mobileNo: "+855 12111222",  email: "tonlebasaak@gmail.com",    role: "Administrator",  lastLogin: "23-03-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=11" },
  { id: "u19", name: "Youvita Chan",      idEmail: "paochinda79@gmail.com",      mobileNo: "+855 81386945",  email: "paochinda79@gmail.com",    role: "Employee",       lastLogin: "22-03-2026", status: "Active", avatar: "https://i.pravatar.cc/150?img=20" },
  { id: "u20", name: "Ratmonita Chea",    idEmail: "ratmonita.chea2@gmail.com",  mobileNo: "+855 87322208",  email: "chea.monita22@gmail.com",  role: "Employee",       lastLogin: "21-03-2026", status: "Inactive", avatar: "https://i.pravatar.cc/150?img=44" },
]
