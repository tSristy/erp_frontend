"use client";

import React,{useCallback,useEffect,useMemo,useRef,useState}from"react";
import{useRouter}from"next/navigation";
import{ChevronDown,Filter,Plus,Search,X}from"lucide-react";
import{DataTable,type Column}from"@/components/ui/DataTable";
import type{EmployeeTransferData}from"@/types/hr/employee-transfer";
import type{HrSelectOption}from"@/types/hr/hr";
import{fetchEmployeeOptions}from"@/services/hr/employee-service";
import{fetchBranchOptions}from"@/services/organizations/branch-service";
import{fetchDepartmentOptions}from"@/services/hr/department-service";
import{deleteEmployeeTransfer,fetchEmployeeTransfers}from"@/services/hr/employee-transfer-service";

export default function EmployeeTransferPage(){
  const router=useRouter();

  const[data,setData]=useState<EmployeeTransferData[]>([]),
    [employees,setEmployees]=useState<HrSelectOption[]>([]),
    [branches,setBranches]=useState<HrSelectOption[]>([]),
    [departments,setDepartments]=useState<HrSelectOption[]>([]),
    [loading,setLoading]=useState(true),
    [searchTerm,setSearchTerm]=useState(""),
    [currentPage,setCurrentPage]=useState(1),
    [totalItems,setTotalItems]=useState(0),
    [errorMessage,setErrorMessage]=useState("");

  const seq=useRef(0),
    itemsPerPage=10;

  const eMap=useMemo(
    ()=>Object.fromEntries(employees.map(o=>[o.value,o.label]))as Record<string,string>,
    [employees]
  ),
  bMap=useMemo(
    ()=>Object.fromEntries(branches.map(o=>[o.value,o.label]))as Record<string,string>,
    [branches]
  ),
  dMap=useMemo(
    ()=>Object.fromEntries(departments.map(o=>[o.value,o.label]))as Record<string,string>,
    [departments]
  );

  const label=(
    text:string,
    id:string|number|null|undefined,
    map:Record<string,string>,
    prefix:string
  )=>text||(id?map[String(id)]:"")||(id?`${prefix} #${id}`:"—");

  const columns:Column<EmployeeTransferData>[]=[
    {
      header:"Employee",
      key:"employee",
      render:r=>
        <span className="font-semibold text-slate-900">
          {label(r.employee,r.employeeId,eMap,"Employee")}
        </span>
    },
    {
      header:"Previous Branch",
      key:"previousBranch",
      render:r=>
        <span className="text-slate-500">
          {label(r.previousBranch,r.previousBranchId,bMap,"Branch")}
        </span>
    },
    {
      header:"New Branch",
      key:"newBranch",
      render:r=>
        <span className="font-semibold text-slate-900">
          {label(r.newBranch,r.newBranchId,bMap,"Branch")}
        </span>
    },
    {
      header:"Previous Department",
      key:"previousDepartment",
      render:r=>
        <span className="text-slate-500">
          {label(r.previousDepartment,r.previousDepartmentId,dMap,"Department")}
        </span>
    },
    {
      header:"New Department",
      key:"newDepartment",
      render:r=>
        <span className="font-semibold text-slate-900">
          {label(r.newDepartment,r.newDepartmentId,dMap,"Department")}
        </span>
    },
    {
      header:"Transfer Date",
      key:"transferDate",
      className:"font-mono text-xs text-slate-500"
    }
  ];

  const load=useCallback(async()=>{
    const id=++seq.current;

    try{
      setLoading(true);
      setErrorMessage("");

      const[a,e,b,d]=await Promise.allSettled([
        fetchEmployeeTransfers({
          page:currentPage,
          limit:itemsPerPage,
          search:searchTerm
        }),
        fetchEmployeeOptions(),
        fetchBranchOptions(),
        fetchDepartmentOptions()
      ]);

      if(id!==seq.current)return;
      if(a.status==="rejected")throw a.reason;

      setData(a.value.data);
      setTotalItems(a.value.total);
      setEmployees(e.status==="fulfilled"?e.value:[]);
      setBranches(b.status==="fulfilled"?b.value:[]);
      setDepartments(d.status==="fulfilled"?d.value:[]);
    }catch(error){
      if(id!==seq.current)return;

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ?error.message
          :"Failed to fetch employee transfers."
      );
    }finally{
      if(id===seq.current)setLoading(false)
    }
  },[currentPage,searchTerm]);

  useEffect(()=>{
    const t=setTimeout(()=>void load(),400);

    return()=>{
      clearTimeout(t);
      seq.current+=1
    }
  },[load]);

  const go=(mode:"create"|"edit"|"view",id?:string|number)=>{
    if(mode==="create"){
      router.push("/hr/employeetransfer/new");
      return
    }

    if(id==null)return;

    router.push(
      `/hr/employeetransfer/${encodeURIComponent(String(id))}${mode==="view"?"?mode=view":""}`
    )
  };

  const del=async(r:EmployeeTransferData)=>{
    if(!confirm("Delete this employee transfer record?"))return;

    try{
      await deleteEmployeeTransfer(r.id);

      if(data.length===1&&currentPage>1)
        setCurrentPage(p=>p-1);
      else
        await load()
    }catch(error){
      setErrorMessage(
        error instanceof Error
          ?error.message
          :"Failed to delete employee transfer."
      )
    }
  };

  return <div className="min-h-screen bg-white p-10 font-sans">
    <div className="mb-10 flex items-center justify-between">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Employee Transfer Management
        </h1>

        <p className="text-xs text-slate-500">
          Maintain employee branch and department transfer records.
        </p>
      </div>

      <button
        onClick={()=>go("create")}
        className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
                                >
                                  <Plus size={16} strokeWidth={3} />
                                  Create new
      </button>
    </div>

    {errorMessage&&
      <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
        {errorMessage}
      </div>
    }

    <div className="relative mb-6">
      <Search
        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        size={18}
      />

      <input
        value={searchTerm}
        onChange={e=>{
          setSearchTerm(e.target.value);
          setCurrentPage(1)
        }}
        placeholder="Search by employee, branch, department, transfer date or remarks..."
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none focus:border-accent-blue"
      />
    </div>

    <div className="mb-8 flex items-center gap-2">
      <button className="rounded-lg border border-slate-200 p-2 text-slate-500">
        <Filter size={18}/>
      </button>

      <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase text-white">
        API Connected
        <X size={14}/>
      </div>

      {["Branch","Department"].map(x=>
        <button
          key={x}
          className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600"
        >
          {x}
          <ChevronDown size={14}/>
        </button>
      )}
    </div>

    {loading?
      <div className="py-20 text-center text-sm text-slate-400">
        Synchronizing with server...
      </div>
      :
      <DataTable
        columns={columns}
        data={data}
        currentPage={currentPage}
        totalPages={Math.max(1,Math.ceil(totalItems/itemsPerPage))}
        onPageChange={setCurrentPage}
        totalItems={totalItems}
        itemsPerPage={itemsPerPage}
        onEdit={r=>go("edit",r.id)}
        onDelete={del}
        onView={r=>go("view",r.id)}
      />
    }
  </div>
}