'use client';

import {
  DrawerForm,
  ProFormDateTimePicker,
  ProFormDigit,
  ProFormSelect,
  ProFormTextArea,
} from '@ant-design/pro-components';
import { Alert, App, Form } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/lib/constants';
import { professionnelService, rdvService, supportService } from '@/services';
import type { ProfessionnelSante, RendezVous, SupportCommercial } from '@/types';
import { estDisponibleCeJour, formatJoursConsultation, jourSemaineDepuisDate } from '../professionnels/utils';

dayjs.extend(customParseFormat);

/** Formats que peut porter le champ date : ISO (RDV existant) ou format d'affichage du picker. */
const FORMATS_DATE_HEURE = ['YYYY-MM-DDTHH:mm:ss', 'YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DDTHH:mm', 'DD/MM/YYYY HH:mm'];

/**
 * ProFormDateTimePicker restitue sa valeur sous forme de chaîne dans le format d'affichage
 * (DD/MM/YYYY HH:mm), que dayjs() seul ne sait pas relire (« Invalid Date » partait au backend).
 */
function lireDateHeure(valeur: unknown): Dayjs | null {
  if (!valeur) return null;
  const d = dayjs.isDayjs(valeur) ? valeur : dayjs(String(valeur), FORMATS_DATE_HEURE, true);
  return d.isValid() ? d : null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rdv?: RendezVous | null;
  delegueId: string;
  onSuccess: () => void;
  prefill?: { professionnelId?: string; dateHeure?: string };
}

interface FormValues {
  professionnelId: string;
  dateHeure: string;
  dureeMinutes: number;
  supportIds: string[];
  notes?: string;
}

/**
 * Supports proposés à la sélection. Un support déjà rattaché au RDV mais retiré du catalogue depuis
 * reste affiché (libellé explicite) pour ne pas apparaître comme un identifiant brut.
 */
export function optionsSupports(supports: SupportCommercial[], dejaRattaches: string[] = []) {
  const options = supports.map((s) => ({ value: s.id, label: `${s.titre} (${s.nombreSlides} slides)` }));
  for (const id of dejaRattaches) {
    if (!supports.some((s) => s.id === id)) options.push({ value: id, label: 'Support retiré du catalogue' });
  }
  return options;
}

export function RdvDrawerForm({ open, onOpenChange, rdv, delegueId, onSuccess, prefill }: Props) {
  const { message } = App.useApp();
  const { user } = useAuth();
  const isEdit = !!rdv;
  const isDelegue = user?.role === UserRole.DELEGUE;
  const [form] = Form.useForm<FormValues>();
  const [professionnels, setProfessionnels] = useState<ProfessionnelSante[]>([]);
  const [supports, setSupports] = useState<SupportCommercial[]>([]);

  useEffect(() => {
    if (!open) return;
    Promise.all([
      professionnelService.getProfessionnels({ delegueId }),
      supportService.getAll(),
    ])
      .then(([p, s]) => { setProfessionnels(p); setSupports(s); })
      .catch(() => {});
  }, [open, delegueId]);

  const professionnelIdChoisi = Form.useWatch('professionnelId', form) ?? rdv?.professionnelId;
  const dateHeureChoisie = Form.useWatch('dateHeure', form);
  const professionnelSelectionne = professionnels.find((p) => p.id === professionnelIdChoisi) ?? null;
  const dateChoisie = lireDateHeure(dateHeureChoisie);
  const jourChoisi = dateChoisie ? jourSemaineDepuisDate(dateChoisie.format('YYYY-MM-DD')) : null;
  const disponible = professionnelSelectionne && jourChoisi
    ? estDisponibleCeJour(professionnelSelectionne.joursConsultation, jourChoisi)
    : true;

  async function handleFinish(values: FormValues) {
    // Le LocalDateTime du backend attend ISO_LOCAL_DATE_TIME (séparateur 'T', sans fuseau).
    const lue = lireDateHeure(values.dateHeure);
    if (!lue) {
      message.error('Date et heure invalides.');
      return false;
    }
    const dateHeure = lue.format('YYYY-MM-DDTHH:mm:ss');
    // Le blocage strict (jours de consultation) ne s'applique qu'au délégué : un
    // manager/admin peut forcer une exception, le backend l'autorise via `forcer`.
    const forcer = !isDelegue;
    try {
      if (isEdit && rdv) {
        await rdvService.update(rdv.id, {
          dateHeure,
          dureeMinutes: values.dureeMinutes,
          supportIds: values.supportIds,
          notes: values.notes,
          forcer,
        });
        message.success('Rendez-vous mis à jour.');
      } else {
        await rdvService.create({
          professionnelId: values.professionnelId,
          delegueId,
          supportIds: values.supportIds,
          dateHeure,
          dureeMinutes: values.dureeMinutes,
          notes: values.notes,
          forcer,
        });
        message.success('Rendez-vous créé avec succès.');
      }
      onSuccess();
      return true;
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Une erreur est survenue.');
      return false;
    }
  }

  return (
    <DrawerForm<FormValues>
      form={form}
      title={isEdit ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous'}
      open={open}
      onOpenChange={onOpenChange}
      onFinish={handleFinish}
      initialValues={
        rdv
          ? {
              professionnelId: rdv.professionnelId,
              dateHeure: rdv.dateHeure,
              dureeMinutes: rdv.dureeMinutes,
              supportIds: rdv.supportIds,
              notes: rdv.notes,
            }
          : { dureeMinutes: 60, ...prefill }
      }
      submitter={{ searchConfig: { submitText: isEdit ? 'Enregistrer' : 'Créer' } }}
      width={480}
    >
      <ProFormSelect
        name="professionnelId"
        label="Professionnel de santé"
        disabled={isEdit}
        rules={[{ required: true, message: 'Sélectionnez un professionnel de santé.' }]}
        options={professionnels.map((p) => ({
          value: p.id,
          label: `${p.titre ? p.titre + ' ' : ''}${p.nom} ${p.prenom ?? ''}`,
        }))}
        showSearch
        fieldProps={{ optionFilterProp: 'label' }}
      />

      {professionnelSelectionne && jourChoisi && !disponible && (
        <Alert
          type={isDelegue ? 'error' : 'warning'}
          showIcon
          style={{ marginBottom: 16 }}
          message={
            isDelegue
              ? "Ce professionnel ne consulte pas ce jour-là."
              : "Attention : ce professionnel ne consulte pas ce jour-là (autorisé pour votre rôle)."
          }
          description={`Jours de consultation : ${formatJoursConsultation(professionnelSelectionne.joursConsultation)}.`}
        />
      )}

      <ProFormDateTimePicker
        name="dateHeure"
        label="Date et heure"
        rules={[
          { required: true, message: 'La date est requise.' },
          {
            validator: async (_, value: string | undefined) => {
              if (!isDelegue || !value || !professionnelSelectionne) return;
              const lue = lireDateHeure(value);
              if (!lue) return;
              const jour = jourSemaineDepuisDate(lue.format('YYYY-MM-DD'));
              if (!estDisponibleCeJour(professionnelSelectionne.joursConsultation, jour)) {
                throw new Error(
                  `Ce professionnel ne consulte pas ce jour-là (${formatJoursConsultation(professionnelSelectionne.joursConsultation)}).`,
                );
              }
            },
          },
        ]}
        fieldProps={{
          format: 'DD/MM/YYYY HH:mm',
          minuteStep: 15,
          disabledDate: (current) => {
            if (!isDelegue || !professionnelSelectionne || !current) return false;
            const jour = jourSemaineDepuisDate(current.format('YYYY-MM-DD'));
            return !estDisponibleCeJour(professionnelSelectionne.joursConsultation, jour);
          },
        }}
      />
      <ProFormDigit
        name="dureeMinutes"
        label="Durée (minutes)"
        rules={[{ required: true, message: 'La durée est requise.' }]}
        min={15}
        max={480}
        fieldProps={{ step: 15 }}
      />
      <ProFormSelect
        name="supportIds"
        label="Supports commerciaux"
        mode="multiple"
        tooltip="Sélectionnez un ou plusieurs supports à présenter, dans l'ordre de présentation."
        rules={[{ required: true, type: 'array', min: 1, message: 'Sélectionnez au moins un support.' }]}
        options={optionsSupports(supports, rdv?.supportIds)}
        fieldProps={{ optionFilterProp: 'label', placeholder: 'Choisir un ou plusieurs supports' }}
      />
      <ProFormTextArea
        name="notes"
        label="Notes"
        fieldProps={{ rows: 3 }}
      />
    </DrawerForm>
  );
}
