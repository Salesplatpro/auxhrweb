import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  HiChevronDown,
  HiChevronRight,
  HiOutlineMagnifyingGlass,
  HiOutlineTrash,
} from 'react-icons/hi2'
import { Link, useNavigate } from 'react-router-dom'

import { Select } from '@/components/forms/Select'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Avatar, Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { Switch } from '@/components/ui/Switch'
import { useDepartmentList } from '@/features/organizations/hooks/useCompanyDetails'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useLadder, useOrgBranch } from '@/features/people/hooks/useStructure'
import { peoplePaths } from '@/features/people/paths'
import {
  deleteVacancy,
  searchOrgChart,
} from '@/features/people/services/structureService'
import {
  OrgCard,
  OrgSearchResult,
  Vacancy,
} from '@/features/people/structureTypes'
import { plural } from '@/features/people/utils/ladder'
import { nameParts } from '@/features/people/utils/nameParts'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './OrgChart.module.scss'
import { LineImportDialog } from './Structure/LineImportDialog'
import { VacancyDialog } from './Structure/VacancyDialog'

const PAGE = 25
const ALL = ''

interface ChartContext {
  organizationId: string
  showDotted: boolean
  openPath: Set<string>
  focusId: string | null
  version: number
  onChanged: () => void
}

/** "3 reports", "1 report, 1 dotted" or "Dotted line to Chidi Eze", as on PMS-03. */
export const cardMeta = (card: OrgCard, parentName: string | null) => {
  if (card.dotted && parentName) return `Dotted line to ${parentName}`
  const reports = plural(card.directReports, 'report')
  return card.dottedReports > 0
    ? `${reports}, ${card.dottedReports} dotted`
    : reports
}

export const branchSummary = (card: OrgCard) =>
  card.peopleBelow > card.directReports
    ? card.teams > 0
      ? `${plural(card.peopleBelow, 'person', 'people')}, ${plural(
          card.teams,
          'team',
        )}`
      : plural(card.peopleBelow, 'person', 'people')
    : null

const VacantCard: React.FC<{
  vacancy: Vacancy
  organizationId: string
  onChanged: () => void
}> = ({ vacancy, organizationId, onChanged }) => {
  const [isRemoving, setIsRemoving] = useState(false)
  const remove = async () => {
    setIsRemoving(true)
    try {
      await deleteVacancy(organizationId, vacancy.id)
      onChanged()
    } catch (err) {
      notify(
        'error',
        getErrorMessage(err, 'We could not remove the vacant role.'),
      )
      setIsRemoving(false)
    }
  }
  return (
    <div className={`${styles.card} ${styles.vacant}`}>
      <div className={styles.who}>
        <span className={styles.name}>{vacancy.roleTitle}</span>
        <span className={styles.muted}>
          {vacancy.job
            ? `${vacancy.job.title}, ${plural(
                vacancy.job.applicants,
                'applicant',
              )}`
            : 'Not linked to a job post'}
        </span>
      </div>
      <Pill tone="neutral" size="sm">
        {vacancy.levelName}
      </Pill>
      <Pill tone="warning" size="sm">
        Vacant
      </Pill>
      <button
        type="button"
        className={styles.iconButton}
        aria-label={`Remove the vacant ${vacancy.roleTitle} role`}
        disabled={isRemoving}
        onClick={() => void remove()}>
        <HiOutlineTrash aria-hidden />
      </button>
    </div>
  )
}

const PersonCard: React.FC<{
  card: OrgCard
  parentName: string | null
  isOpen: boolean
  canOpen: boolean
  focused: boolean
  onToggle: () => void
}> = ({ card, parentName, isOpen, canOpen, focused, onToggle }) => {
  const summary = branchSummary(card)
  return (
    <div
      className={`${styles.card} ${card.dotted ? styles.dottedCard : ''} ${
        focused ? styles.focused : ''
      }`}>
      {canOpen ? (
        <button
          type="button"
          className={styles.iconButton}
          aria-expanded={isOpen}
          aria-label={`${isOpen ? 'Hide' : 'Show'} the people under ${
            card.fullName
          }`}
          onClick={onToggle}>
          {isOpen ? (
            <HiChevronDown aria-hidden />
          ) : (
            <HiChevronRight aria-hidden />
          )}
        </button>
      ) : (
        <span className={styles.spacer} aria-hidden />
      )}
      <Avatar {...nameParts(card.fullName)} size="sm" />
      <div className={styles.who}>
        <Link to={peoplePaths.roleAndLines(card.id)} className={styles.name}>
          {card.fullName}
        </Link>
        <span className={styles.muted}>{card.roleTitle ?? card.jobTitle}</span>
        {summary && <span className={styles.muted}>{summary}</span>}
        {card.managerLeft && (
          <Pill tone="warning" size="sm">
            Their manager has left
          </Pill>
        )}
      </div>
      {card.levelName && (
        <Pill tone="neutral" size="sm">
          {card.levelName}
        </Pill>
      )}
      <span className={styles.meta}>{cardMeta(card, parentName)}</span>
    </div>
  )
}

const Branch: React.FC<{
  context: ChartContext
  parent: OrgCard | null
}> = ({ context, parent }) => {
  const [limit, setLimit] = useState(PAGE)
  const { branch, isLoading, hasError, mutate } = useOrgBranch(
    context.organizationId,
    { parentId: parent?.id, limit, offset: 0 },
  )
  useEffect(() => {
    if (context.version > 0) void mutate()
  }, [context.version, mutate])

  if (isLoading && !branch) return <Spinner />
  if (hasError || !branch) {
    return (
      <p className={styles.muted}>
        We could not load this branch.{' '}
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => void mutate()}>
          Try again
        </button>
      </p>
    )
  }
  const people = branch.people.filter(
    (card) => context.showDotted || !card.dotted,
  )
  return (
    <ul className={parent ? styles.tree : styles.roots}>
      {people.map((card) => (
        <Node
          key={card.id}
          context={context}
          card={card}
          parentName={parent?.fullName ?? null}
        />
      ))}
      {branch.vacancies.map((vacancy) => (
        <li key={vacancy.id} className={styles.node}>
          <VacantCard
            vacancy={vacancy}
            organizationId={context.organizationId}
            onChanged={context.onChanged}
          />
        </li>
      ))}
      {branch.total > branch.people.length && (
        <li className={styles.node}>
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => setLimit(limit + PAGE)}>
            Show {Math.min(PAGE, branch.total - branch.people.length)} more of{' '}
            {branch.total}
          </button>
        </li>
      )}
    </ul>
  )
}

const Node: React.FC<{
  context: ChartContext
  card: OrgCard
  parentName: string | null
}> = ({ context, card, parentName }) => {
  const canOpen =
    !card.dotted &&
    (card.directReports > 0 || (context.showDotted && card.dottedReports > 0))
  const [isOpen, setIsOpen] = useState(context.openPath.has(card.id))
  useEffect(() => {
    if (context.openPath.has(card.id)) setIsOpen(true)
  }, [context.openPath, card.id])
  return (
    <li className={`${styles.node} ${card.dotted ? styles.dottedNode : ''}`}>
      <PersonCard
        card={card}
        parentName={parentName}
        isOpen={isOpen}
        canOpen={canOpen}
        focused={context.focusId === card.id}
        onToggle={() => setIsOpen(!isOpen)}
      />
      {canOpen && isOpen && <Branch context={context} parent={card} />}
    </li>
  )
}

const FlatList: React.FC<{
  context: ChartContext
  departmentId: string
  levelId: string
}> = ({ context, departmentId, levelId }) => {
  const [limit, setLimit] = useState(PAGE)
  const { branch, isLoading } = useOrgBranch(context.organizationId, {
    departmentId: departmentId || undefined,
    levelId: levelId || undefined,
    limit,
    offset: 0,
  })
  if (isLoading && !branch) return <Spinner />
  if (
    !branch ||
    (branch.people.length === 0 && branch.vacancies.length === 0)
  ) {
    return <p className={styles.muted}>Nobody matches these filters.</p>
  }
  return (
    <ul className={styles.roots}>
      {branch.people.map((card) => (
        <li key={card.id} className={styles.node}>
          <PersonCard
            card={card}
            parentName={null}
            isOpen={false}
            canOpen={false}
            focused={false}
            onToggle={() => undefined}
          />
        </li>
      ))}
      {branch.vacancies.map((vacancy) => (
        <li key={vacancy.id} className={styles.node}>
          <VacantCard
            vacancy={vacancy}
            organizationId={context.organizationId}
            onChanged={context.onChanged}
          />
        </li>
      ))}
      {branch.total > branch.people.length && (
        <li>
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => setLimit(limit + PAGE)}>
            Show {Math.min(PAGE, branch.total - branch.people.length)} more of{' '}
            {branch.total}
          </button>
        </li>
      )}
    </ul>
  )
}

export const OrgChart = () => {
  const navigate = useNavigate()
  const { profile } = useProfile()
  const { organizationId, isOwner } = usePeopleAccess()
  const { departments } = useDepartmentList(organizationId ?? '')
  const { ladder } = useLadder(organizationId)
  const {
    branch: top,
    isLoading,
    hasError,
    mutate,
  } = useOrgBranch(organizationId, { limit: 1, offset: 0 })
  const [departmentId, setDepartmentId] = useState(ALL)
  const [levelId, setLevelId] = useState(ALL)
  const [showDotted, setShowDotted] = useState(true)
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<OrgSearchResult[] | null>(null)
  const [openPath, setOpenPath] = useState<Set<string>>(new Set())
  const [focusId, setFocusId] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [vacancyOpen, setVacancyOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const term = useDebouncedValue(search.trim(), 300)

  useEffect(() => {
    if (!organizationId || !term) {
      setResults(null)
      return
    }
    let live = true
    searchOrgChart(organizationId, term)
      .then((people) => live && setResults(people))
      .catch(() => live && setResults([]))
    return () => {
      live = false
    }
  }, [organizationId, term])

  const reload = useCallback(() => {
    setVersion((current) => current + 1)
    void mutate()
  }, [mutate])

  const context = useMemo<ChartContext | null>(
    () =>
      organizationId
        ? {
            organizationId,
            showDotted,
            openPath,
            focusId,
            version,
            onChanged: reload,
          }
        : null,
    [organizationId, showDotted, openPath, focusId, version, reload],
  )

  const choose = (person: OrgSearchResult) => {
    setDepartmentId(ALL)
    setLevelId(ALL)
    setOpenPath(new Set(person.path))
    setFocusId(person.id)
    setSearch('')
    setResults(null)
  }

  const filtered = departmentId !== ALL || levelId !== ALL
  const companyName = profile?.activeOrganization?.name ?? 'your company'

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Org chart' },
        ]}
      />
      <PageHero
        compact
        title="Org chart"
        lead={`Everyone in ${companyName}, drawn from the reporting lines you saved.`}
        actions={
          <div className={styles.headerActions}>
            <Button
              variant="ghost"
              onClick={() => navigate(peoplePaths.levels)}>
              Levels
            </Button>
            <Button
              variant="ghost"
              onClick={() => navigate(peoplePaths.entities)}>
              Entities
            </Button>
            {isOwner && (
              <Button
                variant="ghost"
                onClick={() => navigate(peoplePaths.singleSignOn)}>
                Single sign-on
              </Button>
            )}
            {isOwner && (
              <Button
                variant="ghost"
                onClick={() => navigate(peoplePaths.apiAccess)}>
                API and webhooks
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => navigate(peoplePaths.retention)}>
              Data retention
            </Button>
            <Button variant="ghost" onClick={() => setVacancyOpen(true)}>
              Mark a role as vacant
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate(peoplePaths.importOrganogram)}>
              Import organogram
            </Button>
            <Button variant="ink" pill onClick={() => setImportOpen(true)}>
              Edit reporting lines
            </Button>
          </div>
        }
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !context ? (
        <EmptyState
          title="We could not load the org chart"
          description="Check your connection and try again. Nothing was lost."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : top && top.total === 0 && top.vacancies.length === 0 ? (
        <EmptyState
          title="No people yet"
          description="Add your first employee and they will appear here."
          action={
            <Button onClick={() => navigate(peoplePaths.employees)}>
              Add employee
            </Button>
          }
        />
      ) : (
        <PagePanel>
          <div className={styles.filters}>
            <div className={styles.searchWrap}>
              <label className={styles.search}>
                <HiOutlineMagnifyingGlass size={16} aria-hidden />
                <input
                  type="search"
                  value={search}
                  placeholder="Find a person"
                  aria-label="Find a person"
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              {results && (
                <ul className={styles.results} aria-label="People found">
                  {results.length === 0 ? (
                    <li className={styles.muted}>Nobody found.</li>
                  ) : (
                    results.map((person) => (
                      <li key={person.id}>
                        <button
                          type="button"
                          className={styles.result}
                          onClick={() => choose(person)}>
                          <span className={styles.name}>{person.fullName}</span>
                          <span className={styles.muted}>
                            {person.roleTitle ?? person.jobTitle}
                          </span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>
            <Select
              name="department"
              options={[
                { value: ALL, label: 'All departments' },
                ...departments.map((department) => ({
                  value: department.id,
                  label: department.name,
                })),
              ]}
              value={departmentId}
              onChange={setDepartmentId}
            />
            <Select
              name="level"
              options={[
                { value: ALL, label: 'All levels' },
                ...(ladder?.levels ?? []).map((level) => ({
                  value: level.id,
                  label: level.name,
                })),
              ]}
              value={levelId}
              onChange={setLevelId}
            />
            <Switch
              label="Show dotted-line managers"
              checked={showDotted}
              onChange={setShowDotted}
              className={styles.dottedSwitch}
            />
          </div>
          {filtered ? (
            <FlatList
              context={context}
              departmentId={departmentId}
              levelId={levelId}
            />
          ) : (
            <Branch context={context} parent={null} />
          )}
          <div className={styles.legend}>
            <span className={styles.legendItem}>
              <span className={styles.solidLine} aria-hidden />
              Primary manager, who approves goals
            </span>
            <span className={styles.legendItem}>
              <span className={styles.dashedLine} aria-hidden />
              Dotted-line manager, who sees goals and reports but does not
              approve
            </span>
          </div>
        </PagePanel>
      )}
      {organizationId && (
        <>
          <VacancyDialog
            open={vacancyOpen}
            organizationId={organizationId}
            onClose={() => setVacancyOpen(false)}
            onSaved={() => {
              setVacancyOpen(false)
              reload()
            }}
          />
          <LineImportDialog
            open={importOpen}
            organizationId={organizationId}
            onClose={() => setImportOpen(false)}
            onImported={() => {
              setImportOpen(false)
              reload()
            }}
          />
        </>
      )}
    </PageShell>
  )
}
