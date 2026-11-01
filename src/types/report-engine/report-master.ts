export interface ReportDetailFormData {
  id?: number;
  paramName: string;
  title: string;
  paramType: 'TEXT' | 'NUMBER' | 'DATE' | 'DATETIME' | 'SELECT' | 'MULTISELECT' | 'CHECKBOX' | 'RADIO' | 'TEXTAREA';
  queryList?: string;
  helpText?: string;
  defaultValue?: string;
  htmlClass?: string;
  jsText?: string;
  sortBy: number;
  isMandatory: boolean;
  isActive: boolean;
  dependedElement?: string;
  placeholder?: string;
  multiple: boolean;
}

export interface ReportMasterFormData {
  id?: number;
  code: string;
  title: string;
  rptGroup: string;
  remarks?: string;
  isActive: boolean;
  sqlQuery: string;
  columnHeader?: string;
  sortBy: number;
  parameters: ReportDetailFormData[];
}

export interface ReportMasterRecord extends ReportMasterFormData {
  id: number;
}

export const defaultReportDetail: ReportDetailFormData = {
  paramName: '',
  title: '',
  paramType: 'TEXT',
  sortBy: 0,
  isMandatory: false,
  isActive: true,
  multiple: false,
};

export const defaultReportMaster: ReportMasterFormData = {
  code: '',
  title: '',
  rptGroup: '',
  isActive: true,
  sqlQuery: '',
  sortBy: 0,
  parameters: [],
};
