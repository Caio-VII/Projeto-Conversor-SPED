
import { LayoutDefinition } from './types';

export const SPED_LAYOUTS: Record<string, LayoutDefinition> = {
  '0000': {
    reg: '0000',
    columns: ['REG', 'COD_VER', 'COD_FIN', 'DT_INI', 'DT_FIN', 'NOME', 'CNPJ', 'CPF', 'UF', 'IE', 'COD_MUN', 'IM', 'SUFRAMA', 'IND_PERFIL', 'IND_ATIV']
  },
  'C100': {
    reg: 'C100',
    columns: ['REG', 'IND_OPER', 'IND_EMIT', 'COD_PART', 'COD_MOD', 'COD_SIT', 'SER', 'NUM_DOC', 'CHV_NFE', 'DT_DOC', 'DT_E_S', 'VL_DOC', 'IND_PGTO', 'VL_DESC', 'VL_ABAT_NT', 'VL_MERC', 'IND_FRT', 'VL_FRT', 'VL_SEG', 'VL_OUT_DESP', 'VL_BC_ICMS', 'VL_ICMS', 'VL_BC_ICMS_ST', 'VL_ICMS_ST', 'VL_IPI', 'VL_PIS', 'VL_COFINS', 'VL_PIS_ST', 'VL_COFINS_ST']
  },
  'C170': {
    reg: 'C170',
    columns: ['REG', 'NUM_ITEM', 'COD_ITEM', 'DESCR_COMPL', 'QTD', 'UNID', 'VL_ITEM', 'VL_DESC', 'IND_MOV', 'CST_ICMS', 'CFOP', 'COD_NAT', 'VL_BC_ICMS', 'ALIQ_ICMS', 'VL_ICMS', 'VL_BC_ICMS_ST', 'ALIQ_ST', 'VL_ICMS_ST', 'IND_APUR', 'CST_IPI', 'COD_ENQ', 'VL_BC_IPI', 'ALIQ_IPI', 'VL_IPI', 'CST_PIS', 'VL_BC_PIS', 'ALIQ_PIS_PERC', 'QUANT_BC_PIS', 'ALIQ_PIS_R', 'VL_PIS', 'CST_COFINS', 'VL_BC_COFINS', 'ALIQ_COFINS_PERC', 'QUANT_BC_COFINS', 'ALIQ_COFINS_R', 'VL_COFINS', 'COD_CTA', 'VL_ABAT_NT']
  },
  '9900': {
    reg: '9900',
    columns: ['REG', 'REG_BLC', 'QTD_REG_BLC']
  },
  '9990': {
    reg: '9990',
    columns: ['REG', 'QTD_LIN_9']
  },
  '9999': {
    reg: '9999',
    columns: ['REG', 'QTD_LIN']
  }
};
