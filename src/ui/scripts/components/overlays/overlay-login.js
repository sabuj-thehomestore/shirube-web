import PropTypes from 'prop-types'
import { createElement as h } from 'react'

import Headline from '../headline.js'
import IconKali from '../icons/icon-kali.js'
import IconNavigation from '../icons/icon-navigation.js'
import Input from '../input.js'
import Label from '../label.js'
import Message from '../message.js'
import Spacer from '../spacer.js'
import Spinner from '../spinner.js'
import Text from '../text.js'

import useCreateToken from '../../api/hooks/tokens/use-create-token.js'
import useInputs from '../../hooks/use-inputs.js'

const OverlayLogin = (props) => {
  const createToken = useCreateToken()

  const hasError = createToken.error != null
  const loading = createToken.loading === true
  const isLight = props.theme === 'light'

  const [inputs, onInputChange] = useInputs({
    username: globalThis.env.isDemoMode === true ? 'admin' : '',
    password: globalThis.env.isDemoMode === true ? '123456' : '',
  })

  const onSubmit = async (event) => {
    event.preventDefault()
    const { data } = await createToken.mutate({
      variables: {
        input: inputs,
      },
    })
    props.setToken(data.createToken.payload.id)
  }

  return h(
    'form',
    { className: 'card card--overlay', onSubmit },
    h(
      'div',
      { className: 'card__inner' },
      props.toggleTheme != null &&
        h(
          'div',
          { className: 'align-right' },
          h(
            'button',
            {
              type: 'button',
              className: 'topbar__themeBtn link',
              onClick: props.toggleTheme,
              title: isLight ? 'Switch to dark mode' : 'Switch to light mode',
            },
            h(IconNavigation, {
              name: isLight ? 'moon' : 'sun',
              className: 'topbar__btnIcon',
            }),
            h('span', {}, isLight ? 'Dark' : 'Light'),
          ),
        ),
      h(
        'div',
        { className: 'align-center' },
        h(Spacer, { size: 1 }),
        h(
          'div',
          {
            className: 'header__logo',
            style: { margin: '0 auto 16px', width: '48px', height: '48px', borderRadius: '14px' },
          },
          h(IconKali, {
            className: loading ? 'header__dragon header__dragon--loading' : 'header__dragon',
            style: { width: '30px', height: '30px' },
          }),
        ),
        h(
          Headline,
          {
            type: 'h1',
            size: 'medium',
          },
          'Shirube Analytics',
        ),
        h(
          Text,
          {
            type: 'p',
          },
          'Sign in to your privacy-first analytics command center.',
        ),
      ),

      h(Spacer, { size: 1.4 }),

      hasError && h(Message, { status: 'error' }, createToken.error.message),

      h(Label, {}, 'Username'),
      h(Input, {
        type: 'username',
        required: true,
        disabled: loading,
        focused: true,
        placeholder: 'Enter your username',
        value: inputs.username,
        onChange: onInputChange('username'),
      }),
      h(Label, {}, 'Password'),
      h(Input, {
        type: 'password',
        required: true,
        disabled: loading,
        placeholder: 'Enter your password',
        value: inputs.password,
        onChange: onInputChange('password'),
      }),

      h(Spacer, { size: 0.6 }),
    ),
    h(
      'div',
      { className: 'card__footer' },

      h(
        'button',
        {
          className: 'card__button card__button--primary link',
          disabled: loading,
        },
        loading ? h(Spinner) : 'Sign In to Workspace →',
      ),
    ),
  )
}

OverlayLogin.propTypes = {
  setToken: PropTypes.func.isRequired,
  theme: PropTypes.string,
  toggleTheme: PropTypes.func,
}

export default OverlayLogin
